import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { createPageStore } from "../../src/store/pageStore";
import type { PageStoreApi, PageStoreConfig } from "../../src/store/pageStore";
import { findRootItem } from "../../src/lib/tree";
import type { Container, ContainerKind } from "../../src/types/layout";

let counter = 0;

function makeConfig(kind: ContainerKind = "grid"): PageStoreConfig {
  counter += 1;
  return {
    kind,
    storageKey: `test-page-${counter}`,
    legacyKey: `test-legacy-${counter}`,
    idPrefix:
      kind === "grid"
        ? { item: "item-", track: "track-" }
        : { item: "flex-item-", track: "flex-track-" },
  };
}

/** A grid page loaded with Holy Grail, with an empty history. */
function holyGrail(cfg = makeConfig("grid")) {
  const store = createPageStore(cfg);
  store.getState().loadPreset("holy-grail");
  store.temporal.getState().clear();
  store.getState().breakUndoGroup();
  const s = () => store.getState();
  const root = () => s().root;
  const idOf = (label: string) => {
    const item = root().items.find((i) => i.label === label);
    if (!item) throw new Error(`no item ${label}`);
    return item.id;
  };
  const innerOf = (id: string): Container => {
    const inner = findRootItem(root(), id)?.inner;
    if (!inner) throw new Error(`no inner on ${id}`);
    return inner;
  };
  const pastCount = () => store.temporal.getState().pastStates.length;
  return { store, cfg, s, root, idOf, innerOf, pastCount };
}

/** Whether any root item's inner container holds an item with `id`. */
function findInner(root: Container, id: string) {
  for (const item of root.items) {
    const inner = item.inner;
    if (inner && inner.items.some((i) => i.id === id)) return inner;
  }
  return undefined;
}

beforeEach(() => {
  localStorage.clear();
});

afterEach(() => {
  vi.useRealTimers();
});

describe("createPageStore", () => {
  it("edits the root at page level and the inner container when drilled in", () => {
    const { s, root, idOf, innerOf } = holyGrail();
    const headerId = idOf("Header");
    const rootCountBefore = root().items.length;
    s().makeContainer(headerId, "flex");
    s().enterItem(headerId);
    s().addItem();
    expect(innerOf(headerId).items).toHaveLength(4); // flex default has 3
    expect(root().items).toHaveLength(rootCountBefore);
  });

  it("refuses makeContainer and enterItem for inner items (depth rule)", () => {
    const { s, root, idOf, innerOf } = holyGrail();
    const headerId = idOf("Header");
    s().makeContainer(headerId, "flex");
    s().enterItem(headerId);
    const innerItemId = innerOf(headerId).items[0].id;
    s().makeContainer(innerItemId, "grid");
    expect(findInner(root(), innerItemId)?.items[0].inner).toBeUndefined();
    s().exitItem();
    s().enterItem(innerItemId);
    expect(s().editingItemId).toBeNull();
  });

  it("refuses makeContainer when the item already has an inner container", () => {
    const { s, idOf, innerOf } = holyGrail();
    const headerId = idOf("Header");
    s().makeContainer(headerId, "flex");
    s().makeContainer(headerId, "grid");
    expect(innerOf(headerId).kind).toBe("flex");
  });

  it("records no undo step for no-op actions, selection, enter and exit", () => {
    const { s, idOf, pastCount } = holyGrail();
    const headerId = idOf("Header");
    const before = pastCount();
    s().setGap({ row: s().root.gap.row });
    s().selectItem(headerId);
    s().enterItem(headerId);
    s().exitItem();
    expect(pastCount()).toBe(before);
  });

  it("exitItem selects the item that was exited; enterItem clears the selection", () => {
    const { s, idOf } = holyGrail();
    const headerId = idOf("Header");
    s().selectItem(idOf("Nav"));
    s().enterItem(headerId);
    expect(s().selectedItemId).toBeNull();
    s().exitItem();
    expect(s().editingItemId).toBeNull();
    expect(s().selectedItemId).toBe(headerId);
  });

  it("removing the selected item clears the selection", () => {
    const { s, idOf } = holyGrail();
    const navId = idOf("Nav");
    s().selectItem(navId);
    s().removeItem(navId);
    expect(s().selectedItemId).toBeNull();
  });

  it("deleting an item with an inner container is undone in one step", () => {
    const { s, root, idOf } = holyGrail();
    const headerId = idOf("Header");
    s().makeContainer(headerId, "flex");
    s().breakUndoGroup();
    s().removeItem(headerId);
    expect(findRootItem(root(), headerId)).toBeUndefined();
    s().undo();
    expect(findRootItem(root(), headerId)?.inner?.kind).toBe("flex");
  });

  it("undo of a page-level change while drilled in returns to page level", () => {
    const { s, root, idOf } = holyGrail();
    const headerId = idOf("Header");
    s().updateGridItem(headerId, { gridRowEnd: 3 });
    s().breakUndoGroup();
    s().enterItem(headerId);
    s().undo();
    expect(s().editingItemId).toBeNull();
    expect(findRootItem(root(), headerId)).toMatchObject({ gridRowEnd: 2 });
  });

  // A track resize pauses undo tracking while the track follows the pointer.
  // Changes made while paused are not undo steps, so they must not move the
  // level that the next undo returns to.
  it("an abandoned paused change inside an item does not change where undo goes", () => {
    const { store, s, root, idOf, innerOf } = holyGrail();
    const headerId = idOf("Header");
    s().makeContainer(headerId, "grid");
    s().breakUndoGroup();
    const gapBefore = root().gap.row;
    s().setGap({ row: 24 });
    s().breakUndoGroup();
    s().enterItem(headerId);
    const inner = innerOf(headerId);
    const trackId = inner.kind === "grid" ? inner.columns[0].id : "";
    store.temporal.getState().pause();
    s().updateTrack("columns", trackId, { value: 3 });
    s().updateTrack("columns", trackId, { value: 1 });
    store.temporal.getState().resume();

    s().undo();

    expect(s().editingItemId).toBeNull();
    expect(root().gap.row).toBe(gapBefore);
  });

  it("a completed paused change inside an item undoes into the item, then to the page", () => {
    const { store, s, root, idOf, innerOf } = holyGrail();
    const headerId = idOf("Header");
    s().makeContainer(headerId, "grid");
    s().breakUndoGroup();
    const gapBefore = root().gap.row;
    s().setGap({ row: 24 });
    s().breakUndoGroup();
    s().enterItem(headerId);
    const inner = innerOf(headerId);
    const trackId = inner.kind === "grid" ? inner.columns[0].id : "";
    // As ResizeHandles does: move while paused, rewind, then one tracked set.
    store.temporal.getState().pause();
    s().updateTrack("columns", trackId, { value: 3 });
    s().updateTrack("columns", trackId, { value: 1 });
    store.temporal.getState().resume();
    s().breakUndoGroup();
    s().updateTrack("columns", trackId, { value: 3 });
    s().breakUndoGroup();
    s().exitItem();

    s().undo();
    expect(s().editingItemId).toBe(headerId);
    const undone = innerOf(headerId);
    expect(undone.kind === "grid" && undone.columns[0].value).toBe(1);
    expect(root().gap.row).toBe(24);

    s().undo();
    expect(s().editingItemId).toBeNull();
    expect(root().gap.row).toBe(gapBefore);
  });

  it("undo of an inner change while at page level enters that item", () => {
    const { s, idOf, innerOf } = holyGrail();
    const headerId = idOf("Header");
    s().makeContainer(headerId, "flex");
    s().breakUndoGroup();
    s().enterItem(headerId);
    s().setGap({ row: 20 });
    s().exitItem();
    s().undo();
    expect(s().editingItemId).toBe(headerId);
    expect(innerOf(headerId).gap.row).toBe(8);
  });

  it("redo moves to the level of the redone change", () => {
    const { s, idOf, innerOf } = holyGrail();
    const headerId = idOf("Header");
    s().makeContainer(headerId, "flex");
    s().breakUndoGroup();
    s().enterItem(headerId);
    s().setGap({ row: 20 });
    s().exitItem();
    s().undo();
    s().exitItem();
    s().redo();
    expect(s().editingItemId).toBe(headerId);
    expect(innerOf(headerId).gap.row).toBe(20);

    // A page-level change redone while drilled in goes back to page level.
    s().exitItem();
    s().breakUndoGroup();
    s().updateGridItem(headerId, { gridRowEnd: 3 });
    s().undo();
    s().enterItem(headerId);
    s().redo();
    expect(s().editingItemId).toBeNull();
  });

  it("undo that removes the entered item's container returns to page level", () => {
    const { s, root, idOf } = holyGrail();
    const headerId = idOf("Header");
    s().makeContainer(headerId, "grid");
    s().breakUndoGroup();
    s().enterItem(headerId);
    s().undo();
    expect(findRootItem(root(), headerId)?.inner).toBeUndefined();
    expect(s().editingItemId).toBeNull();
  });

  it("makeContainer and removeContainer keep the view on the entered item", () => {
    const { s, root, idOf } = holyGrail();
    const headerId = idOf("Header");
    s().enterItem(headerId);
    s().makeContainer(headerId, "grid");
    expect(s().editingItemId).toBe(headerId);
    expect(s().editLevel).toBeNull();
    s().removeContainer(headerId);
    expect(s().editingItemId).toBe(headerId);
    expect(findRootItem(root(), headerId)?.inner).toBeUndefined();
  });

  it("undo and redo with nothing to undo or redo leave the view and selection alone", () => {
    const { store, s, idOf, pastCount } = holyGrail();
    const headerId = idOf("Header");
    s().makeContainer(headerId, "flex");
    store.temporal.getState().clear();
    s().breakUndoGroup();
    s().enterItem(headerId);
    const innerId = s().root.items.find((i) => i.id === headerId)?.inner
      ?.items[0].id;
    s().selectItem(innerId ?? null);

    s().undo();
    expect(s().editingItemId).toBe(headerId);
    expect(s().selectedItemId).toBe(innerId);
    s().redo();
    expect(s().editingItemId).toBe(headerId);
    expect(s().selectedItemId).toBe(innerId);
    expect(pastCount()).toBe(0);
    expect(store.temporal.getState().futureStates).toHaveLength(0);
  });

  it("keeps the selection only if the item exists at the new level", () => {
    const { s, idOf } = holyGrail();
    const headerId = idOf("Header");
    const navId = idOf("Nav");

    // Page-level change undone at page level: Nav is still there.
    s().updateGridItem(navId, { gridRowEnd: 4 });
    s().breakUndoGroup();
    s().selectItem(navId);
    s().undo();
    expect(s().editingItemId).toBeNull();
    expect(s().selectedItemId).toBe(navId);

    // Inner change undone from page level: Header is not in its own inner.
    s().makeContainer(headerId, "flex");
    s().breakUndoGroup();
    s().enterItem(headerId);
    s().setGap({ row: 30 });
    s().exitItem();
    expect(s().selectedItemId).toBe(headerId);
    s().undo();
    expect(s().editingItemId).toBe(headerId);
    expect(s().selectedItemId).toBeNull();
  });

  it("never groups changes from two levels into one undo step", () => {
    vi.useFakeTimers();
    const { s, root, idOf, innerOf } = holyGrail();
    const headerId = idOf("Header");
    s().makeContainer(headerId, "flex");
    s().breakUndoGroup();
    s().updateGridItem(headerId, { gridRowEnd: 3 });
    vi.advanceTimersByTime(100);
    s().enterItem(headerId);
    s().setGap({ row: 24 });
    s().undo();
    expect(innerOf(headerId).gap.row).toBe(8);
    expect(findRootItem(root(), headerId)).toMatchObject({ gridRowEnd: 3 });
    s().undo();
    expect(findRootItem(root(), headerId)).toMatchObject({ gridRowEnd: 2 });
  });

  it("loadPreset inside an item replaces only the inner container", () => {
    const { s, root, idOf, innerOf } = holyGrail();
    const headerId = idOf("Header");
    const rootCountBefore = root().items.length;
    s().makeContainer(headerId, "flex");
    s().enterItem(headerId);
    s().loadPreset("flex-navbar");
    expect(innerOf(headerId).kind).toBe("flex");
    if (innerOf(headerId).kind !== "flex") return;
    expect(innerOf(headerId).justifyContent).toBe("space-between");
    expect(root().items.length).toBe(rootCountBefore);
    // Its own undo step, at the inner level.
    s().exitItem();
    s().undo();
    expect(s().editingItemId).toBe(headerId);
    expect(innerOf(headerId).items.map((i) => i.label)).toEqual([
      "Item 1",
      "Item 2",
      "Item 3",
    ]);
  });

  it("loadPreset ignores a preset of the other kind", () => {
    const { s, root, pastCount } = holyGrail();
    const before = root();
    const steps = pastCount();
    s().loadPreset("flex-navbar");
    expect(root()).toBe(before);
    expect(pastCount()).toBe(steps);
  });

  it("loadPreset of a matching layout only clears the selection", () => {
    const { s, root, idOf, pastCount } = holyGrail();
    const before = root();
    const steps = pastCount();
    s().selectItem(idOf("Nav"));
    s().loadPreset("holy-grail");
    expect(root()).toBe(before);
    expect(pastCount()).toBe(steps);
    expect(s().selectedItemId).toBeNull();
  });

  it("reset at page level clears inner containers; inside it restores the default of that kind", () => {
    const { s, root, idOf, innerOf } = holyGrail();
    const headerId = idOf("Header");
    s().makeContainer(headerId, "flex");
    s().enterItem(headerId);
    s().setGap({ row: 40 });
    s().removeItem(innerOf(headerId).items[0].id);
    s().reset();
    expect(innerOf(headerId).kind).toBe("flex");
    expect(innerOf(headerId).gap.row).toBe(8);
    expect(innerOf(headerId).items).toHaveLength(3);
    expect(root().items.length).toBe(5);

    s().exitItem();
    s().reset();
    expect(root().kind).toBe("grid");
    expect(root().items).toHaveLength(0);
    expect(root().items.some((i) => i.inner)).toBe(false);
  });

  it("saves { root } only and restores inner containers on reload", () => {
    const { s, cfg, idOf } = holyGrail();
    const headerId = idOf("Header");
    s().makeContainer(headerId, "flex");
    s().enterItem(headerId);
    s().selectItem(null);

    const saved = JSON.parse(localStorage.getItem(cfg.storageKey) ?? "null");
    expect(Object.keys(saved.state)).toEqual(["root"]);

    const reloaded = createPageStore(cfg);
    const inner = findRootItem(reloaded.getState().root, headerId)?.inner;
    expect(inner?.kind).toBe("flex");
    expect(reloaded.getState().editingItemId).toBeNull();
    expect(reloaded.temporal.getState().pastStates).toHaveLength(0);
  });

  it("migrates the legacy key when the new key is missing and leaves the legacy key untouched", () => {
    const cfg = makeConfig("grid");
    const legacyLabels = ["Old A", "Old B"];
    const legacyJSON = JSON.stringify({
      state: {
        columns: [
          { id: "track-1", value: 1, unit: "fr" },
          { id: "track-2", value: 1, unit: "fr" },
        ],
        rows: [{ id: "track-3", value: 1, unit: "fr" }],
        gap: { row: 4, column: 4 },
        justifyItems: "stretch",
        alignItems: "stretch",
        justifyContent: "stretch",
        alignContent: "stretch",
        items: legacyLabels.map((label, i) => ({
          id: `item-${i + 1}`,
          label,
          color: "#6c5ce7",
          gridColumnStart: i + 1,
          gridColumnEnd: i + 2,
          gridRowStart: 1,
          gridRowEnd: 2,
        })),
        gridTemplateAreas: null,
      },
      version: 1,
    });
    localStorage.setItem(cfg.legacyKey, legacyJSON);
    const s2 = createPageStore(cfg);
    expect(s2.getState().root.items.map((i) => i.label)).toEqual(legacyLabels);
    s2.getState().addItem();
    expect(localStorage.getItem(cfg.legacyKey)).toBe(legacyJSON);
  });

  // Spec fallback order: the new key if readable, otherwise the old key,
  // otherwise the default. Text that is not JSON is not readable.
  describe("a new key holding text that is not JSON", () => {
    function legacyGridJSON(labels: string[]) {
      return JSON.stringify({
        state: {
          columns: [{ id: "track-1", value: 1, unit: "fr" }],
          rows: [{ id: "track-2", value: 1, unit: "fr" }],
          gap: { row: 4, column: 4 },
          justifyItems: "stretch",
          alignItems: "stretch",
          justifyContent: "stretch",
          alignContent: "stretch",
          items: labels.map((label, i) => ({
            id: `item-${i + 1}`,
            label,
            color: "#6c5ce7",
            gridColumnStart: 1,
            gridColumnEnd: 2,
            gridRowStart: 1,
            gridRowEnd: 2,
          })),
          gridTemplateAreas: null,
        },
        version: 1,
      });
    }

    it("falls back to the legacy key, and never writes the legacy key", () => {
      const cfg = makeConfig("grid");
      const legacyJSON = legacyGridJSON(["Old A", "Old B"]);
      localStorage.setItem(cfg.storageKey, "{not json");
      localStorage.setItem(cfg.legacyKey, legacyJSON);

      const store = createPageStore(cfg);

      expect(store.getState().root.items.map((i) => i.label)).toEqual([
        "Old A",
        "Old B",
      ]);
      store.getState().addItem();
      expect(localStorage.getItem(cfg.legacyKey)).toBe(legacyJSON);
      const saved = JSON.parse(localStorage.getItem(cfg.storageKey) ?? "null");
      expect(saved.state.root.items).toHaveLength(3);
    });

    it("falls back to the default page when there is no legacy key", () => {
      const cfg = makeConfig("flex");
      localStorage.setItem(cfg.storageKey, "{not json");

      const store = createPageStore(cfg);

      expect(store.getState().root.kind).toBe("flex");
      expect(store.getState().root.items.map((i) => i.id)).toEqual([
        "flex-item-1",
        "flex-item-2",
        "flex-item-3",
      ]);
      expect(localStorage.getItem(cfg.legacyKey)).toBeNull();
    });

    it("does not affect the other page", () => {
      const flexCfg = makeConfig("flex");
      const saved = createPageStore(flexCfg);
      saved.getState().addItem();
      const savedIds = saved.getState().root.items.map((i) => i.id);
      const gridCfg = makeConfig("grid");
      localStorage.setItem(gridCfg.storageKey, "{not json");

      createPageStore(gridCfg);
      const flexReloaded = createPageStore(flexCfg);

      expect(flexReloaded.getState().root.items.map((i) => i.id)).toEqual(
        savedIds,
      );
    });
  });

  it("starts from the default page when nothing is saved", () => {
    const store = createPageStore(makeConfig("flex"));
    const { root } = store.getState();
    expect(root.kind).toBe("flex");
    expect(root.items.map((i) => i.id)).toEqual([
      "flex-item-1",
      "flex-item-2",
      "flex-item-3",
    ]);
    expect(store.temporal.getState().pastStates).toHaveLength(0);
  });

  it("re-seeds ids past restored root and inner ids", () => {
    const cfg = makeConfig("grid");
    const root = {
      kind: "grid",
      columns: [{ id: "track-2", value: 1, unit: "fr" }],
      rows: [{ id: "track-3", value: 1, unit: "fr" }],
      gap: { row: 8, column: 8 },
      justifyItems: "stretch",
      alignItems: "stretch",
      justifyContent: "stretch",
      alignContent: "stretch",
      gridTemplateAreas: null,
      items: [
        {
          id: "item-7",
          label: "Box",
          color: "#6c5ce7",
          gridColumnStart: 1,
          gridColumnEnd: 2,
          gridRowStart: 1,
          gridRowEnd: 2,
          inner: {
            kind: "flex",
            direction: "row",
            wrap: "nowrap",
            justifyContent: "flex-start",
            alignItems: "stretch",
            alignContent: "stretch",
            gap: { row: 8, column: 8 },
            items: [
              {
                id: "item-9",
                label: "Inner",
                color: "#6c5ce7",
                grow: 0,
                shrink: 1,
                basis: { value: 0, unit: "auto" },
                order: 0,
              },
            ],
          },
        },
      ],
    };
    localStorage.setItem(
      cfg.storageKey,
      JSON.stringify({ state: { root }, version: 1 }),
    );
    const store = createPageStore(cfg);
    expect(findRootItem(store.getState().root, "item-7")?.inner?.kind).toBe(
      "flex",
    );
    store.getState().addItem();
    const ids = store.getState().root.items.map((i) => i.id);
    expect(ids).toEqual(["item-7", "item-10"]);
    store.getState().addTrack("columns");
    const columns =
      store.getState().root.kind === "grid"
        ? (store.getState().root as { columns: { id: string }[] }).columns
        : [];
    expect(columns.map((c) => c.id)).toEqual(["track-2", "track-4"]);
  });

  it("two page stores have independent undo histories", () => {
    const grid: PageStoreApi = createPageStore(makeConfig("grid"));
    const flex: PageStoreApi = createPageStore(makeConfig("flex"));
    grid.getState().setGap({ row: 30 });
    flex.getState().setGap({ row: 40 });
    grid.getState().undo();
    expect(grid.getState().root.gap.row).toBe(8);
    expect(flex.getState().root.gap.row).toBe(40);
    expect(flex.temporal.getState().pastStates).toHaveLength(1);
  });

  it("two page stores have independent undo grouping", () => {
    vi.useFakeTimers();
    const a = createPageStore(makeConfig("grid"));
    const b = createPageStore(makeConfig("grid"));
    a.getState().setGap({ row: 10 });
    b.getState().setGap({ row: 10 });
    b.getState().breakUndoGroup();
    vi.advanceTimersByTime(100);
    // b's break must not split a's burst into two steps.
    a.getState().setGap({ row: 12 });
    expect(a.temporal.getState().pastStates).toHaveLength(1);
  });

  it("grid-only actions are no-ops on a flex page and vice versa", () => {
    const flex = createPageStore(makeConfig("flex"));
    const before = flex.getState().root;
    flex.getState().addTrack("columns");
    flex.getState().setAlignment("justifyItems", "center");
    expect(flex.getState().root).toBe(before);

    const { s, root } = holyGrail();
    const gridBefore = root();
    s().setContainer("direction", "column");
    s().moveItem(0, 1);
    expect(root()).toBe(gridBefore);
  });
});
