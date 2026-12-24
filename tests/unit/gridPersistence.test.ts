import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { isGridLayout } from "../../src/lib/layoutPersistence";
import type { GridState } from "../../src/types/grid";
import type { GridContainer } from "../../src/types/layout";

/** Where the grid page is saved. */
const KEY = "css-tools-grid-page";
/** Where the old grid store saved its layout; read once, as a migration. */
const LEGACY_KEY = "css-tools-grid-layout";

/**
 * Imports a fresh grid page, as a page reload would. `getState()` gives the
 * page with its root container's fields on top.
 */
async function loadStore() {
  vi.resetModules();
  const { useGridPage } = await import("../../src/store/pages");
  const { persist } = useGridPage as unknown as {
    persist: { hasHydrated(): boolean };
  };
  return {
    getState: () => {
      const page = useGridPage.getState();
      return { ...page, ...(page.root as GridContainer) };
    },
    temporal: useGridPage.temporal,
    persist,
  };
}

/** The saved root container. */
function savedState(): GridState {
  const raw = localStorage.getItem(KEY);
  if (raw === null) throw new Error("nothing saved");
  return (JSON.parse(raw) as { state: { root: GridState } }).state.root;
}

/** A layout as the old grid store saved it: the page migrates it on load. */
function seed(state: unknown): void {
  localStorage.setItem(LEGACY_KEY, JSON.stringify({ state, version: 1 }));
}

function validLayout() {
  const track = (n: number) => ({ id: `track-${n}`, value: 1, unit: "fr" });
  return {
    columns: [track(1), track(2), track(3)],
    rows: [track(4), track(5), track(6)],
    gap: { row: 4, column: 4 },
    justifyItems: "center",
    alignItems: "stretch",
    justifyContent: "space-between",
    alignContent: "stretch",
    items: [
      {
        id: "item-7",
        label: "Box",
        color: "#000000",
        gridColumnStart: 1,
        gridColumnEnd: 2,
        gridRowStart: 1,
        gridRowEnd: 2,
      },
    ],
    gridTemplateAreas: null,
  };
}

describe("grid layout persistence", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("writes layout to localStorage", async () => {
    const page = await loadStore();
    page.getState().addColumn();
    expect(savedState().columns).toHaveLength(4);
    expect(JSON.parse(localStorage.getItem(KEY) ?? "{}").version).toBe(1);
    expect(savedState()).not.toHaveProperty("selectedItemId");
  });

  it("restores a saved layout on load, with no undo history", async () => {
    const first = await loadStore();
    first.getState().loadPreset("holy-grail");

    const page = await loadStore();
    const state = page.getState();
    expect(state.columns.map((c) => c.unit)).toEqual(["px", "fr", "px"]);
    expect(state.items.map((i) => i.label)).toEqual([
      "Header",
      "Nav",
      "Main",
      "Aside",
      "Footer",
    ]);
    expect(page.temporal.getState().pastStates).toHaveLength(0);
  });

  // Requirement: a layout saved under another version number is still
  // loaded (and validated) rather than silently discarded.
  it("restores a layout saved under an older version", async () => {
    localStorage.setItem(
      LEGACY_KEY,
      JSON.stringify({ state: validLayout(), version: 0 }),
    );
    const page = await loadStore();
    expect(page.getState().justifyItems).toBe("center");
    expect(page.getState().items.map((i) => i.label)).toEqual(["Box"]);
  });

  it("finishes hydrating a saved layout without errors", async () => {
    const error = vi.spyOn(console, "error");
    const warn = vi.spyOn(console, "warn");
    seed(validLayout());

    const page = await loadStore();

    expect(page.getState().gap).toEqual({ row: 4, column: 4 });
    expect(page.persist.hasHydrated()).toBe(true);
    expect(error).not.toHaveBeenCalled();
    expect(warn).not.toHaveBeenCalled();
  });

  it("re-seeds track and item ids after restore", async () => {
    seed(validLayout());
    const page = await loadStore();
    page.getState().addRow();
    page.getState().addItem();

    const { columns, rows, items } = page.getState();
    const trackIds = [...columns, ...rows].map((t) => t.id);
    expect(rows[rows.length - 1].id).toBe("track-7");
    expect(new Set(trackIds).size).toBe(trackIds.length);
    expect(items.map((i) => i.id)).toEqual(["item-7", "item-8"]);
  });

  it.each([
    ["corrupt data", "{not json"],
    ["wrong shape", JSON.stringify({ state: { columns: [] }, version: 1 })],
  ])("falls back to defaults on %s", async (_name, raw) => {
    localStorage.setItem(LEGACY_KEY, raw);
    const page = await loadStore();
    const { columns, rows, gap, items } = page.getState();
    expect(columns).toHaveLength(3);
    expect(rows).toHaveLength(3);
    expect(gap).toEqual({ row: 8, column: 8 });
    expect(items).toEqual([]);
  });

  it.each([
    ["reversed", 3, 1, 1, 3],
    ["equal", 2, 2, 2, 3],
    ["negative", -1, -1, 1, 2],
    ["zero-based", 0, 3, 1, 3],
  ])(
    "repairs %s item lines and keeps the rest",
    async (_name, start, end, wantStart, wantEnd) => {
      const layout = validLayout();
      seed({
        ...layout,
        items: [
          {
            ...layout.items[0],
            gridColumnStart: start,
            gridColumnEnd: end,
            gridRowStart: start,
            gridRowEnd: end,
          },
        ],
      });
      const page = await loadStore();
      const { items, gap } = page.getState();
      expect(items).toEqual([
        {
          ...layout.items[0],
          gridColumnStart: wantStart,
          gridColumnEnd: wantEnd,
          gridRowStart: wantStart,
          gridRowEnd: wantEnd,
        },
      ]);
      expect(gap).toEqual(layout.gap);
    },
  );

  // JSON saves NaN and Infinity as null.
  it.each([
    ["negative", -4, -10],
    ["non-finite", null, null],
  ])(
    "clamps %s gaps and track values to 0",
    async (_name, gapRow, trackValue) => {
      const layout = validLayout();
      const [first, ...others] = layout.columns;
      seed({
        ...layout,
        gap: { row: gapRow, column: 4 },
        columns: [{ ...first, value: trackValue }, ...others],
      });
      const page = await loadStore();
      const { columns, rows, gap, items } = page.getState();
      expect(gap).toEqual({ row: 0, column: 4 });
      expect(columns).toEqual([{ ...first, value: 0 }, ...others]);
      expect(rows).toEqual(layout.rows);
      expect(items).toEqual(layout.items);
    },
  );

  it.each(["columns", "rows"] as const)(
    "keeps a layout with all %s removed",
    async (axis) => {
      const layout = validLayout();
      const items = [layout.items[0], { ...layout.items[0], id: "item-8" }];
      seed({ ...layout, [axis]: [], items });
      const page = await loadStore();
      expect(page.getState()[axis]).toEqual([]);
      expect(page.getState().items).toEqual(items);
    },
  );

  it("does not let saved data overwrite store actions", async () => {
    seed({ ...validLayout(), addColumn: "nope" });
    const page = await loadStore();
    page.getState().addColumn();
    expect(page.getState().columns).toHaveLength(4);
  });

  it("reset() overwrites the saved layout", async () => {
    const page = await loadStore();
    page.getState().addColumn();
    page.getState().reset();
    expect(savedState().columns).toHaveLength(3);
  });

  it("saves the result of undo and redo", async () => {
    const page = await loadStore();
    page.getState().addColumn();

    page.getState().undo();
    expect(savedState().columns).toHaveLength(3);
    expect(page.temporal.getState().futureStates).toHaveLength(1);

    page.getState().redo();
    expect(savedState().columns).toHaveLength(4);
    expect(page.temporal.getState().pastStates).toHaveLength(1);
  });
});

describe("isGridLayout", () => {
  const base = validLayout();
  const track = base.columns[0];
  const item = base.items[0];

  it("accepts a valid layout, including named areas", () => {
    expect(isGridLayout(base)).toBe(true);
    expect(isGridLayout({ ...base, gridTemplateAreas: [["a", "b"]] })).toBe(
      true,
    );
  });

  it("accepts empty area cells written as a dot", () => {
    expect(isGridLayout({ ...base, gridTemplateAreas: [[".", "a-1"]] })).toBe(
      true,
    );
  });

  it.each<[string, unknown]>([
    ["null", null],
    ["a string", "layout"],
    ["numeric track id", { ...base, columns: [{ ...track, id: 1 }] }],
    ["negative track value", { ...base, rows: [{ ...track, value: -1 }] }],
    ["non-finite value", { ...base, rows: [{ ...track, value: null }] }],
    ["unknown unit", { ...base, columns: [{ ...track, unit: "em" }] }],
    ["negative gap", { ...base, gap: { row: -1, column: 0 } }],
    ["missing gap", { ...base, gap: undefined }],
    ["unknown justifyItems", { ...base, justifyItems: "space-between" }],
    ["unknown alignItems", { ...base, alignItems: "baseline" }],
    ["unknown justifyContent", { ...base, justifyContent: "left" }],
    ["unknown alignContent", { ...base, alignContent: "left" }],
    ["items not an array", { ...base, items: {} }],
    ["null item", { ...base, items: [null] }],
    ["start equal to end", { ...base, items: [{ ...item, gridRowEnd: 1 }] }],
    ["fractional line", { ...base, items: [{ ...item, gridColumnEnd: 2.5 }] }],
    ["missing label", { ...base, items: [{ ...item, label: undefined }] }],
    ["unknown alignSelf", { ...base, items: [{ ...item, alignSelf: "x" }] }],
    [
      "content value as justifySelf",
      { ...base, items: [{ ...item, justifySelf: "space-around" }] },
    ],
    ["flat areas", { ...base, gridTemplateAreas: ["a"] }],
    ["numeric area", { ...base, gridTemplateAreas: [[1]] }],
    ["no area rows", { ...base, gridTemplateAreas: [] }],
    ["an empty area row", { ...base, gridTemplateAreas: [[]] }],
    ["ragged areas", { ...base, gridTemplateAreas: [["a", "b"], ["a"]] }],
    ["area name with a space", { ...base, gridTemplateAreas: [["a b"]] }],
    ["area name with a quote", { ...base, gridTemplateAreas: [['a"']] }],
    ["duplicate track ids", { ...base, rows: base.columns }],
    ["duplicate item ids", { ...base, items: [item, item] }],
  ])("rejects %s", (_name, value) => {
    expect(isGridLayout(value)).toBe(false);
  });
});
