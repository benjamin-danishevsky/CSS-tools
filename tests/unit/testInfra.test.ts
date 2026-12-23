import { describe, it, expect, vi, afterEach } from "vitest";
import { resetAllStores } from "../setup";
import { useGridStore } from "../../src/store/gridStore";
import { useFlexStore } from "../../src/store/flexStore";
import { useModeStore, MODE_STORAGE_KEY } from "../../src/store/modeStore";
import { makeGridState, makeGridItem, makeTrack } from "../fixtures/grid";
import { makeFlexState, makeFlexItem } from "../fixtures/flex";

const grid = () => useGridStore.getState();
const flex = () => useFlexStore.getState();
const mode = () => useModeStore.getState();
const histories = () => [
  useGridStore.temporal.getState(),
  useFlexStore.temporal.getState(),
];

function expectDefaultGrid() {
  const sizes = ({ value, unit }: { value: number; unit: string }) =>
    `${value}${unit}`;
  expect(grid().columns.map(sizes)).toEqual(["1fr", "1fr", "1fr"]);
  expect(grid().rows.map(sizes)).toEqual(["1fr", "1fr", "1fr"]);
  expect(grid()).toMatchObject({
    gap: { row: 8, column: 8 },
    justifyItems: "stretch",
    alignItems: "stretch",
    justifyContent: "stretch",
    alignContent: "stretch",
    items: [],
    selectedItemId: null,
    gridTemplateAreas: null,
  });
}

function expectDefaultFlex() {
  expect(flex()).toMatchObject({
    direction: "row",
    wrap: "nowrap",
    justifyContent: "flex-start",
    alignItems: "stretch",
    alignContent: "stretch",
    gap: { row: 8, column: 8 },
    selectedItemId: null,
  });
  expect(flex().items.map((item) => item.label)).toEqual([
    "Item 1",
    "Item 2",
    "Item 3",
  ]);
}

/** Changes every store, leaving history and storage non-empty. */
function dirtyEverything() {
  grid().loadPreset("holy-grail");
  grid().selectItem(grid().items[0].id);
  flex().loadPreset("flex-card-wrap");
  flex().selectItem(flex().items[0].id);
  mode().setMode("flex");
}

afterEach(() => {
  vi.useRealTimers();
});

describe("resetAllStores", () => {
  it("restores the default grid layout", () => {
    dirtyEverything();
    resetAllStores();
    expectDefaultGrid();
  });

  it("restores the default flex layout", () => {
    dirtyEverything();
    resetAllStores();
    expectDefaultFlex();
  });

  it("restores grid mode", () => {
    dirtyEverything();
    resetAllStores();
    expect(mode().mode).toBe("grid");
  });

  it("clears both undo histories, including redo steps", () => {
    dirtyEverything();
    grid().undo();
    flex().undo();
    resetAllStores();
    for (const history of histories()) {
      expect(history.pastStates).toHaveLength(0);
      expect(history.futureStates).toHaveLength(0);
    }
  });

  it("clears localStorage", () => {
    dirtyEverything();
    localStorage.setItem("unrelated", "x");
    expect(localStorage.getItem(MODE_STORAGE_KEY)).toBe("flex");
    resetAllStores();
    expect(localStorage.length).toBe(0);
  });

  it("turns paused undo tracking back on", () => {
    for (const history of histories()) history.pause();
    resetAllStores();
    for (const history of histories()) expect(history.isTracking).toBe(true);
  });

  it("records the next edit even when the clock is frozen", () => {
    vi.useFakeTimers();
    grid().addColumn();
    flex().addItem();
    resetAllStores();
    grid().addColumn();
    flex().addItem();
    for (const store of [useGridStore, useFlexStore]) {
      expect(store.temporal.getState().pastStates).toHaveLength(1);
    }
  });
});

// The second test relies on the first one having run.
describe("global beforeEach", () => {
  it("leaves the stores changed", () => {
    dirtyEverything();
    for (const history of histories()) history.pause();
    expect(mode().mode).toBe("flex");
  });

  it("starts the next test from the defaults", () => {
    expectDefaultGrid();
    expectDefaultFlex();
    expect(mode().mode).toBe("grid");
    expect(localStorage.length).toBe(0);
    for (const history of histories()) {
      expect(history.isTracking).toBe(true);
      expect(history.pastStates).toHaveLength(0);
    }
  });
});

describe("grid fixtures", () => {
  it("builds the default 3x3 grid", () => {
    const state = makeGridState();
    expect(state.columns.map((t) => t.id)).toEqual(["c1", "c2", "c3"]);
    expect(state.rows.map((t) => t.id)).toEqual(["r1", "r2", "r3"]);
    for (const track of [...state.columns, ...state.rows]) {
      expect(track).toMatchObject({ value: 1, unit: "fr" });
    }
    expect(state).toMatchObject({
      gap: { row: 8, column: 8 },
      justifyItems: "stretch",
      alignItems: "stretch",
      justifyContent: "stretch",
      alignContent: "stretch",
      items: [],
      selectedItemId: null,
      gridTemplateAreas: null,
    });
  });

  it("builds a one-cell item and a 1fr track", () => {
    expect(makeGridItem()).toEqual({
      id: "i1",
      label: "Item 1",
      color: "#6c5ce7",
      gridColumnStart: 1,
      gridColumnEnd: 2,
      gridRowStart: 1,
      gridRowEnd: 2,
    });
    expect(makeTrack()).toEqual({ id: "t1", value: 1, unit: "fr" });
  });

  it("applies overrides and keeps the other defaults", () => {
    const state = makeGridState({
      gap: { row: 1, column: 2 },
      items: [makeGridItem({ label: "Nav", gridColumnEnd: 3 })],
    });
    expect(state.gap).toEqual({ row: 1, column: 2 });
    expect(state.items[0]).toMatchObject({ label: "Nav", gridColumnEnd: 3 });
    expect(state.items[0].gridRowEnd).toBe(2);
    expect(state.columns).toHaveLength(3);
    expect(makeTrack({ unit: "px", value: 200 })).toEqual({
      id: "t1",
      value: 200,
      unit: "px",
    });
  });

  it("returns fresh objects on every call", () => {
    makeGridState().columns.push(makeTrack());
    makeGridState().gap.row = 99;
    expect(makeGridState().columns).toHaveLength(3);
    expect(makeGridState().gap.row).toBe(8);
  });
});

describe("flex fixtures", () => {
  const defaultItem = {
    id: "i1",
    label: "Item 1",
    color: "#000000",
    grow: 0,
    shrink: 1,
    basis: { value: 0, unit: "auto" },
    order: 0,
  };

  it("builds a default container with one default item", () => {
    expect(makeFlexItem()).toEqual(defaultItem);
    expect(makeFlexState()).toEqual({
      direction: "row",
      wrap: "nowrap",
      justifyContent: "flex-start",
      alignItems: "stretch",
      alignContent: "stretch",
      gap: { row: 8, column: 8 },
      items: [defaultItem],
      selectedItemId: null,
    });
  });

  it("applies overrides and keeps the other defaults", () => {
    const state = makeFlexState({ wrap: "wrap", items: [] });
    expect(state).toMatchObject({ wrap: "wrap", items: [], direction: "row" });
    expect(makeFlexItem({ grow: 2 })).toEqual({ ...defaultItem, grow: 2 });
  });

  it("returns fresh objects on every call", () => {
    makeFlexItem().basis.value = 99;
    makeFlexState().items.push(makeFlexItem());
    expect(makeFlexItem().basis.value).toBe(0);
    expect(makeFlexState().items).toHaveLength(1);
  });
});
