import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { useGridStore } from "../../src/store/gridStore";
import { useFlexStore } from "../../src/store/flexStore";

// Undo rules (agreed 2026-12-23):
// - selecting an item is never an undo step;
// - changes less than 500ms apart are one undo step (e.g. typing "250");
// - Reset or loading a preset is always its own step, and none at all when
//   the layout already matches.

const GROUP_MS = 500;

function stepsOf(store: typeof useGridStore | typeof useFlexStore): number {
  return store.temporal.getState().pastStates.length;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date("2026-12-23T12:00:00Z"));
  localStorage.clear();
  useGridStore.getState().reset();
  useGridStore.temporal.getState().clear();
  useFlexStore.getState().reset();
  useFlexStore.temporal.getState().clear();
  vi.advanceTimersByTime(GROUP_MS * 2);
});

afterEach(() => {
  vi.useRealTimers();
});

describe.each([
  ["grid", useGridStore],
  ["flex", useFlexStore],
] as const)("%s store undo history", (_name, store) => {
  const get = () => store.getState();

  it("does not record selecting an item", () => {
    get().addItem();
    vi.advanceTimersByTime(GROUP_MS * 2);
    const before = stepsOf(store);
    const id = get().items[0].id;
    get().selectItem(id);
    get().selectItem(null);
    expect(stepsOf(store)).toBe(before);
  });

  it("groups quick changes (typing 2, 25, 250) into one step", () => {
    const original = get().gap.row;
    get().setGap({ row: 2 });
    vi.advanceTimersByTime(100);
    get().setGap({ row: 25 });
    vi.advanceTimersByTime(100);
    get().setGap({ row: 250 });
    expect(stepsOf(store)).toBe(1);
    get().undo();
    expect(get().gap.row).toBe(original);
  });

  it("keeps changes more than 500ms apart as separate steps", () => {
    get().setGap({ row: 10 });
    vi.advanceTimersByTime(GROUP_MS + 100);
    get().setGap({ row: 20 });
    expect(stepsOf(store)).toBe(2);
    get().undo();
    expect(get().gap.row).toBe(10);
  });

  it("records a change made right after an undo", () => {
    get().setGap({ row: 10 });
    vi.advanceTimersByTime(GROUP_MS + 100);
    get().setGap({ row: 20 });
    vi.advanceTimersByTime(GROUP_MS + 100);
    get().undo();
    expect(get().gap.row).toBe(10);
    get().setGap({ row: 40 });
    get().undo();
    expect(get().gap.row).toBe(10);
  });

  it("adds no step when Reset is pressed on an unchanged layout", () => {
    get().reset();
    expect(stepsOf(store)).toBe(0);
  });

  it("makes Reset its own step even right after a change", () => {
    get().setGap({ row: 30 });
    get().reset();
    expect(stepsOf(store)).toBe(2);
    get().undo();
    expect(get().gap.row).toBe(30);
  });

  it("starts a new undo group on Reset even when nothing changes", () => {
    const original = get().gap.row;
    get().setGap({ row: original + 1 });
    vi.advanceTimersByTime(200);
    get().setGap({ row: original }); // grouped; layout is the default again
    vi.advanceTimersByTime(200);
    get().reset(); // nothing to reset
    vi.advanceTimersByTime(200);
    get().setGap({ row: original + 5 });
    expect(stepsOf(store)).toBe(2);
  });

  it("clears the selection on Reset without adding a step", () => {
    get().reset();
    get().addItem();
    vi.advanceTimersByTime(GROUP_MS * 2);
    get().reset();
    vi.advanceTimersByTime(GROUP_MS * 2);
    const before = stepsOf(store);
    get().selectItem(get().items[0]?.id ?? null);
    get().reset();
    expect(stepsOf(store)).toBe(before);
    expect(get().selectedItemId).toBeNull();
  });
});

describe("loading the same preset twice", () => {
  it("adds no second step in the grid store", () => {
    useGridStore.getState().loadPreset("dashboard");
    vi.advanceTimersByTime(GROUP_MS * 2);
    const before = stepsOf(useGridStore);
    useGridStore.getState().loadPreset("dashboard");
    expect(stepsOf(useGridStore)).toBe(before);
  });

  it("adds no second step in the flex store", () => {
    useFlexStore.getState().loadPreset("flex-card-wrap");
    vi.advanceTimersByTime(GROUP_MS * 2);
    const before = stepsOf(useFlexStore);
    useFlexStore.getState().loadPreset("flex-card-wrap");
    expect(stepsOf(useFlexStore)).toBe(before);
  });

  it("still records switching to a different preset", () => {
    useGridStore.getState().loadPreset("dashboard");
    useGridStore.getState().loadPreset("kanban");
    expect(stepsOf(useGridStore)).toBe(2);
    useGridStore.getState().undo();
    expect(useGridStore.getState().items.map((i) => i.label)).toContain(
      "Stats",
    );
  });
});

describe("first edit after a saved layout is restored on page load", () => {
  it.each([
    ["grid", "../../src/store/gridStore", "css-tools-grid-layout"],
    ["flex", "../../src/store/flexStore", "css-tools-flex-layout"],
  ])("is recorded in the %s store", async (_name, path, key) => {
    // Save a layout, then load a fresh copy of the store as a reload would.
    const fresh = await import(/* @vite-ignore */ path);
    const store = (fresh.useGridStore ?? fresh.useFlexStore) as
      typeof useGridStore | typeof useFlexStore;
    store.getState().setGap({ row: 33 });
    expect(localStorage.getItem(key)).toContain("33");

    vi.resetModules();
    const reloaded = await import(/* @vite-ignore */ path);
    const again = (reloaded.useGridStore ??
      reloaded.useFlexStore) as typeof store;
    expect(again.getState().gap.row).toBe(33);

    again.getState().setGap({ row: 44 });
    expect(again.temporal.getState().pastStates).toHaveLength(1);
    again.getState().undo();
    expect(again.getState().gap.row).toBe(33);
  });
});

// Requirement: an update that changes nothing (dropping an item on its own
// cell, a track resize that rounds to the same value) is not an undo step,
// and the store keeps the same array/object references.
describe("grid store no-op updates", () => {
  const get = () => useGridStore.getState();

  beforeEach(() => {
    get().addItem();
    vi.advanceTimersByTime(GROUP_MS * 2);
  });

  it("adds no step when updateTrack sets the same value and unit", () => {
    const before = stepsOf(useGridStore);
    const columns = get().columns;
    const { id, value, unit } = columns[0];
    get().updateTrack("columns", id, { value, unit });
    expect(stepsOf(useGridStore)).toBe(before);
    expect(get().columns).toBe(columns);
  });

  it("adds no step when updateTrack targets an unknown id", () => {
    const before = stepsOf(useGridStore);
    const rows = get().rows;
    get().updateTrack("rows", "no-such-track", { value: 5 });
    expect(stepsOf(useGridStore)).toBe(before);
    expect(get().rows).toBe(rows);
  });

  it("adds no step when setGap sets the current gap", () => {
    const before = stepsOf(useGridStore);
    const gap = get().gap;
    get().setGap({ row: gap.row, column: gap.column });
    get().setGap({});
    expect(stepsOf(useGridStore)).toBe(before);
    expect(get().gap).toBe(gap);
  });

  it("adds no step when an item is dropped on its own cell", () => {
    const before = stepsOf(useGridStore);
    const items = get().items;
    const item = items[0];
    get().updateItem(item.id, {
      gridColumnStart: item.gridColumnStart,
      gridColumnEnd: item.gridColumnEnd,
      gridRowStart: item.gridRowStart,
      gridRowEnd: item.gridRowEnd,
    });
    expect(stepsOf(useGridStore)).toBe(before);
    expect(get().items).toBe(items);
    expect(get().items[0]).toBe(item);
  });

  it("adds no step when clearing an alignment that is not set", () => {
    const before = stepsOf(useGridStore);
    const items = get().items;
    get().updateItem(items[0].id, {
      justifySelf: undefined,
      alignSelf: undefined,
    });
    expect(stepsOf(useGridStore)).toBe(before);
    expect(get().items).toBe(items);
  });

  it("adds no step when updateItem targets an unknown id", () => {
    const before = stepsOf(useGridStore);
    const items = get().items;
    get().updateItem("no-such-item", { label: "X" });
    expect(stepsOf(useGridStore)).toBe(before);
    expect(get().items).toBe(items);
  });

  it("adds no step when a sanitised value equals the current one", () => {
    get().setGap({ row: 0 });
    vi.advanceTimersByTime(GROUP_MS * 2);
    const before = stepsOf(useGridStore);
    const gap = get().gap;
    get().setGap({ row: -5 }); // sanitised to 0, which it already is
    expect(stepsOf(useGridStore)).toBe(before);
    expect(get().gap).toBe(gap);
  });

  it("still records a real change from each action", () => {
    const before = stepsOf(useGridStore);
    get().updateTrack("columns", get().columns[0].id, { value: 3 });
    vi.advanceTimersByTime(GROUP_MS * 2);
    get().setGap({ row: 24 });
    vi.advanceTimersByTime(GROUP_MS * 2);
    get().updateItem(get().items[0].id, { gridColumnEnd: 3 });
    expect(stepsOf(useGridStore)).toBe(before + 3);
  });
});

describe("undo and redo keep a paused history paused", () => {
  // A track resize pauses undo tracking for the whole drag. An undo or redo
  // during that time (possible with a second pointer) must not switch
  // tracking back on, or the rest of the drag is recorded step by step.
  it.each([
    ["grid", useGridStore],
    ["flex", useFlexStore],
  ] as const)("%s: undo while paused leaves tracking paused", (_, store) => {
    store.temporal.getState().pause();
    store.getState().undo();
    expect(store.temporal.getState().isTracking).toBe(false);
    store.getState().redo();
    expect(store.temporal.getState().isTracking).toBe(false);
    store.temporal.getState().resume();
  });

  it("undo while tracking leaves tracking on", () => {
    useGridStore.getState().undo();
    expect(useGridStore.temporal.getState().isTracking).toBe(true);
  });
});
