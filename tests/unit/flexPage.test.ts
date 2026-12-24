import { describe, it, expect, beforeEach, vi } from "vitest";
import { useFlexPage, useGridPage } from "../../src/store/pages";
import type { PageStoreApi } from "../../src/store/pageStore";
import { isFlexLayout } from "../../src/lib/layoutPersistence";
import { ITEM_COLORS } from "../../src/lib/itemColors";
import type { FlexPresetKey } from "../../src/types/flex";
import type { FlexContainer } from "../../src/types/layout";
import { gridRoot } from "../fixtures/pages";

/** Where the flex page is saved. */
const STORAGE_KEY = "css-tools-flex-page";
/** Where the old flex store saved its layout; read once, as a migration. */
const LEGACY_KEY = "css-tools-flex-layout";

const PRESET_KEYS: FlexPresetKey[] = [
  "flex-navbar",
  "flex-centered",
  "flex-card-wrap",
  "flex-sidebar",
  "flex-equal-columns",
];

/** The page (selection, actions) with its root container's fields on top. */
function withRoot(store: PageStoreApi) {
  const page = store.getState();
  return { ...page, ...(page.root as FlexContainer) };
}

const state = () => withRoot(useFlexPage);
const history = () => useFlexPage.temporal.getState();
const labels = () => state().items.map((i) => i.label);

const savedItem = {
  id: "flex-item-7",
  label: "Saved",
  color: "#6c5ce7",
  grow: 1,
  shrink: 0,
  basis: { value: 120, unit: "px" },
  order: -2,
};

const savedLayout = {
  direction: "column",
  wrap: "nowrap",
  justifyContent: "flex-start",
  alignItems: "stretch",
  alignContent: "stretch",
  gap: { row: 8, column: 8 },
  items: [savedItem],
};

describe("flex page initial state", () => {
  it("initial state has 3 items with flex 0 1 auto", () => {
    expect(state()).toMatchObject({
      direction: "row",
      wrap: "nowrap",
      justifyContent: "flex-start",
      alignItems: "stretch",
      alignContent: "stretch",
      gap: { row: 8, column: 8 },
      selectedItemId: null,
    });
    expect(state().items).toHaveLength(3);
    expect(labels()).toEqual(["Item 1", "Item 2", "Item 3"]);
    for (const item of state().items) {
      expect(item).toMatchObject({
        grow: 0,
        shrink: 1,
        basis: { value: 0, unit: "auto" },
        order: 0,
      });
      expect(item.id).toMatch(/^flex-item-\d+$/);
    }
    expect(state().items.map((i) => i.color)).toEqual(ITEM_COLORS.slice(0, 3));
  });
});

describe("flex page actions", () => {
  it('addItem appends "Item 4"', () => {
    state().addItem();
    expect(state().items).toHaveLength(4);
    expect(state().items[3]).toMatchObject({
      label: "Item 4",
      color: ITEM_COLORS[3],
      grow: 0,
      shrink: 1,
      basis: { value: 0, unit: "auto" },
      order: 0,
    });
    expect(new Set(state().items.map((i) => i.id)).size).toBe(4);
  });

  it("setContainer changes a container property", () => {
    state().setContainer("direction", "row-reverse");
    state().setContainer("alignItems", "baseline");
    expect(state().direction).toBe("row-reverse");
    expect(state().alignItems).toBe("baseline");
  });

  it("updateFlexItem stores the label as given", () => {
    const { id } = state().items[0];
    state().updateFlexItem(id, { label: "  " });
    expect(state().items[0].label).toBe("  ");
  });

  it("updateFlexItem clamps negative and NaN", () => {
    const { id } = state().items[0];
    state().updateFlexItem(id, {
      grow: -2,
      shrink: NaN,
      basis: { value: -10, unit: "px" },
    });
    expect(state().items[0]).toMatchObject({
      grow: 0,
      shrink: 0,
      basis: { value: 0, unit: "px" },
    });
  });

  it("updateFlexItem turns infinite values into 0", () => {
    const { id } = state().items[0];
    state().updateFlexItem(id, {
      grow: Infinity,
      basis: { value: Infinity, unit: "%" },
      order: Infinity,
    });
    expect(state().items[0]).toMatchObject({
      grow: 0,
      basis: { value: 0, unit: "%" },
      order: 0,
    });
  });

  it("updateFlexItem truncates order but keeps negatives", () => {
    const { id } = state().items[0];
    state().updateFlexItem(id, { order: -1.7 });
    expect(state().items[0].order).toBe(-1);
    state().updateFlexItem(id, { order: -0.5 });
    expect(Object.is(state().items[0].order, 0)).toBe(true);
    state().updateFlexItem(id, { order: NaN });
    expect(state().items[0].order).toBe(0);
  });

  it("updateFlexItem can set and clear alignSelf", () => {
    const { id } = state().items[0];
    state().updateFlexItem(id, { alignSelf: "center" });
    expect(state().items[0].alignSelf).toBe("center");
    state().updateFlexItem(id, { alignSelf: undefined });
    expect(state().items[0].alignSelf).toBeUndefined();
  });

  it("updateFlexItem that changes nothing adds no undo step", () => {
    const { id } = state().items[0];
    state().updateFlexItem("missing", { grow: 2 });
    state().updateFlexItem(id, {
      grow: -3,
      shrink: 1,
      basis: { value: 0, unit: "auto" },
    });
    expect(history().pastStates).toHaveLength(0);
  });

  it("clearing an unset alignSelf adds no undo step", () => {
    state().updateFlexItem(state().items[0].id, { alignSelf: undefined });
    expect(history().pastStates).toHaveLength(0);
  });

  it("setGap clamps", () => {
    state().setGap({ row: -5 });
    expect(state().gap).toEqual({ row: 0, column: 8 });
    state().setGap({ column: NaN });
    expect(state().gap).toEqual({ row: 0, column: 0 });
  });

  it("setGap that changes nothing adds no undo step", () => {
    state().setGap({ row: 8 });
    state().setGap({});
    expect(history().pastStates).toHaveLength(0);
  });

  it("moveItem reorders", () => {
    state().moveItem(0, 2);
    expect(labels()).toEqual(["Item 2", "Item 3", "Item 1"]);
  });

  it("moveItem no-op adds no undo step", () => {
    const before = state().items;
    state().moveItem(1, 1);
    state().moveItem(0, 9);
    state().moveItem(-1, 0);
    state().moveItem(3, 0);
    state().moveItem(0.5, 1);
    expect(state().items).toBe(before);
    expect(history().pastStates).toHaveLength(0);
  });

  it("removeItem clears selection", () => {
    const { id } = state().items[0];
    state().selectItem(id);
    state().removeItem(id);
    expect(state().items).toHaveLength(2);
    expect(state().selectedItemId).toBeNull();
  });

  it("removeItem keeps another selection and ignores unknown ids", () => {
    const [first, second] = state().items;
    state().selectItem(second.id);
    state().removeItem(first.id);
    expect(state().selectedItemId).toBe(second.id);
    history().clear();
    state().removeItem("missing");
    expect(history().pastStates).toHaveLength(0);
  });

  it("removing every item leaves an empty layout", () => {
    for (const { id } of state().items) state().removeItem(id);
    expect(state().items).toEqual([]);
  });

  it("undo restores previous state; selection changes are not undo steps", () => {
    state().selectItem(state().items[0].id);
    expect(history().pastStates).toHaveLength(0);
    state().addItem();
    state().undo();
    expect(state().items).toHaveLength(3);
    state().redo();
    expect(state().items).toHaveLength(4);
  });

  it("keeps at most 50 undo steps", () => {
    // Changes under 500ms apart are grouped, so space them out.
    vi.useFakeTimers();
    try {
      for (let i = 1; i <= 60; i++) {
        vi.advanceTimersByTime(600);
        state().setGap({ row: 100 + i });
      }
      expect(history().pastStates).toHaveLength(50);
    } finally {
      vi.useRealTimers();
    }
  });

  it("reset restores defaults", () => {
    state().setContainer("wrap", "wrap");
    state().addItem();
    state().reset();
    expect(state().wrap).toBe("nowrap");
    expect(labels()).toEqual(["Item 1", "Item 2", "Item 3"]);
  });
});

describe("flex page presets", () => {
  it('loadPreset("flex-card-wrap")', () => {
    state().selectItem(state().items[0].id);
    state().loadPreset("flex-card-wrap");
    expect(state().wrap).toBe("wrap");
    expect(state().gap).toEqual({ row: 16, column: 16 });
    expect(labels()).toEqual(
      [1, 2, 3, 4, 5, 6].map((n) => `Card ${n}`),
    );
    expect(state().items[0]).toMatchObject({
      grow: 1,
      shrink: 1,
      basis: { value: 160, unit: "px" },
    });
    expect(state().selectedItemId).toBeNull();
  });

  const flex = (grow: number, shrink: number, value: number, unit: string) => ({
    grow,
    shrink,
    basis: { value, unit },
  });

  it.each([
    [
      "flex-navbar",
      { justifyContent: "space-between", alignItems: "center" },
      ["Logo", "Links", "Sign in"].map((label) => ({
        label,
        ...flex(0, 1, 0, "auto"),
      })),
    ],
    [
      "flex-centered",
      { justifyContent: "center", alignItems: "center" },
      [{ label: "Card", ...flex(0, 1, 300, "px") }],
    ],
    [
      "flex-sidebar",
      { gap: { row: 8, column: 8 } },
      [
        { label: "Sidebar", ...flex(0, 0, 240, "px") },
        { label: "Main", ...flex(1, 1, 0, "px") },
      ],
    ],
    [
      "flex-equal-columns",
      { gap: { row: 16, column: 16 } },
      [1, 2, 3].map((n) => ({ label: `Column ${n}`, ...flex(1, 1, 0, "px") })),
    ],
  ] as const)("%s matches its definition", (key, container, items) => {
    state().setContainer("direction", "column");
    state().loadPreset(key);
    expect(state()).toMatchObject({ direction: "row", ...container });
    expect(state().items).toMatchObject(items);
    expect(state().items).toHaveLength(items.length);
  });

  it("each preset key loads without throwing", () => {
    for (const key of PRESET_KEYS) {
      expect(() => state().loadPreset(key)).not.toThrow();
      expect(isFlexLayout(state())).toBe(true);
    }
  });
});

describe("isFlexLayout", () => {
  it("accepts a valid layout", () => {
    expect(isFlexLayout(savedLayout)).toBe(true);
    expect(isFlexLayout({ ...savedLayout, items: [] })).toBe(true);
  });

  const withItem = (patch: object) => ({
    ...savedLayout,
    items: [{ ...savedItem, ...patch }],
  });

  it.each<[string, unknown]>([
    ["null", null],
    ["a string", "layout"],
    ["an empty object", {}],
    ["unknown direction", { ...savedLayout, direction: "up" }],
    ["unknown wrap", { ...savedLayout, wrap: "yes" }],
    ["unknown justifyContent", { ...savedLayout, justifyContent: "stretch" }],
    ["unknown alignItems", { ...savedLayout, alignItems: "space-between" }],
    ["unknown alignContent", { ...savedLayout, alignContent: "baseline" }],
    ["missing gap", { ...savedLayout, gap: undefined }],
    ["negative gap", { ...savedLayout, gap: { row: -1, column: 0 } }],
    ["non-array items", { ...savedLayout, items: "nope" }],
    ["null item", { ...savedLayout, items: [null] }],
    ["numeric id", withItem({ id: 7 })],
    ["missing label", withItem({ label: undefined })],
    ["missing color", withItem({ color: undefined })],
    ["negative grow", withItem({ grow: -1 })],
    ["string shrink", withItem({ shrink: "1" })],
    ["missing basis", withItem({ basis: undefined })],
    ["negative basis", withItem({ basis: { value: -1, unit: "px" } })],
    ["unknown basis unit", withItem({ basis: { value: 1, unit: "em" } })],
    ["infinite order", withItem({ order: Infinity })],
    ["unknown alignSelf", withItem({ alignSelf: "left" })],
    ["fractional order", withItem({ order: 1.5 })],
    ["duplicate item ids", { ...savedLayout, items: [savedItem, savedItem] }],
  ])("rejects %s", (_name, value) => {
    expect(isFlexLayout(value)).toBe(false);
  });
});

describe("flex page saving", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  /**
   * A fresh flex page. `saved` is put where the old flex store saved its
   * layout: the page reads it once, with the same repair rules.
   */
  async function load(saved?: string) {
    if (saved !== undefined) localStorage.setItem(LEGACY_KEY, saved);
    vi.resetModules();
    const { useFlexPage: store } = await import("../../src/store/pages");
    const { persist } = store as unknown as {
      persist: { hasHydrated(): boolean };
    };
    return {
      getState: () => withRoot(store),
      temporal: store.temporal,
      persist,
    };
  }

  const seed = (layout: object) =>
    JSON.stringify({ state: layout, version: 1 });

  it("writes layout to localStorage", async () => {
    const store = await load();
    store.getState().selectItem(store.getState().items[0].id);
    store.getState().addItem();
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null");
    expect(saved.version).toBe(1);
    expect(saved.state.root.items).toHaveLength(4);
    expect(Object.keys(saved.state.root).sort()).toEqual(
      ["kind", ...Object.keys(savedLayout)].sort(),
    );
  });

  const savedItemCount = (): number =>
    JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "null").state.root.items
      .length;

  it("undo is saved", async () => {
    const store = await load();
    store.getState().addItem();
    store.getState().undo();
    expect(savedItemCount()).toBe(3);
    expect(store.temporal.getState().pastStates).toHaveLength(0);
  });

  it("redo is saved", async () => {
    const store = await load();
    store.getState().addItem();
    store.getState().undo();
    store.getState().redo();
    expect(savedItemCount()).toBe(4);
    expect(store.temporal.getState().pastStates).toHaveLength(1);
    expect(store.temporal.getState().futureStates).toHaveLength(0);
  });

  it("restores a saved layout on load", async () => {
    const store = await load(seed(savedLayout));
    expect(store.getState().direction).toBe("column");
    expect(store.getState().items).toEqual([savedItem]);
    expect(store.getState().selectedItemId).toBeNull();
    expect(store.temporal.getState().pastStates).toHaveLength(0);
    expect(store.persist.hasHydrated()).toBe(true);
  });

  // Requirement: a layout saved under another version number is still
  // loaded (and validated) rather than silently discarded.
  it("restores a layout saved under an older version", async () => {
    const store = await load(
      JSON.stringify({ state: savedLayout, version: 0 }),
    );
    expect(store.getState().direction).toBe("column");
    expect(store.getState().items).toEqual([savedItem]);
  });

  it("re-seeds ids after restore", async () => {
    const store = await load(seed(savedLayout));
    store.getState().addItem();
    expect(store.getState().items[1].id).toBe("flex-item-8");
  });

  it("ignores extra saved keys", async () => {
    const store = await load(
      seed({ ...savedLayout, selectedItemId: "flex-item-7", addItem: 1 }),
    );
    expect(store.getState().selectedItemId).toBeNull();
    expect(typeof store.getState().addItem).toBe("function");
  });

  it("restores a fractional order truncated, keeping the layout", async () => {
    const store = await load(
      seed({ ...savedLayout, items: [{ ...savedItem, order: 1.5 }] }),
    );
    expect(store.getState().direction).toBe("column");
    expect(store.getState().items).toEqual([{ ...savedItem, order: 1 }]);
  });

  it("restores negative sizes as 0, keeping the layout", async () => {
    const store = await load(
      seed({
        ...savedLayout,
        gap: { row: -4, column: 12 },
        items: [
          {
            ...savedItem,
            grow: -2,
            shrink: -1,
            basis: { value: -10, unit: "px" },
          },
        ],
      }),
    );
    expect(store.getState().direction).toBe("column");
    expect(store.getState().gap).toEqual({ row: 0, column: 12 });
    expect(store.getState().items[0]).toEqual({
      ...savedItem,
      grow: 0,
      shrink: 0,
      basis: { value: 0, unit: "px" },
    });
  });

  it("restores non-finite numbers as 0", async () => {
    // JSON.parse reads an overflowing literal such as 1e999 as Infinity.
    const store = await load(
      seed(savedLayout)
        .replace('"grow":1', '"grow":1e999')
        .replace('"order":-2', '"order":-1e999'),
    );
    expect(store.getState().direction).toBe("column");
    expect(store.getState().items[0]).toMatchObject({ grow: 0, order: 0 });
  });

  it("still rejects a wrong type rather than repairing it", async () => {
    const store = await load(
      seed({ ...savedLayout, items: [{ ...savedItem, grow: "2" }] }),
    );
    expect(store.getState().direction).toBe("row");
    expect(store.getState().items).toHaveLength(3);
  });

  it("falls back to defaults on duplicate item ids", async () => {
    const item = { ...savedItem, id: "flex-item-3" };
    const store = await load(seed({ ...savedLayout, items: [item, item] }));
    expect(store.getState().direction).toBe("row");
    expect(store.getState().items.map((i) => i.label)).toEqual([
      "Item 1",
      "Item 2",
      "Item 3",
    ]);
  });

  it("falls back to defaults on corrupt data", async () => {
    const store = await load("{not json");
    expect(store.getState().items).toHaveLength(3);
    expect(store.temporal.getState().pastStates).toHaveLength(0);
  });

  it("falls back to defaults on wrong shape", async () => {
    const store = await load(seed({ items: "nope" }));
    expect(store.getState().items).toHaveLength(3);
    expect(store.getState().direction).toBe("row");
  });
});

describe("flex page isolation", () => {
  it("flex page is independent of grid page", () => {
    useGridPage.getState().addItem();
    state().undo();
    expect(gridRoot().items).toHaveLength(1);
  });
});
