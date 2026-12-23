import { describe, it, expect, vi, afterEach } from "vitest";
import { resetAllStores } from "../setup";
import { useGridStore } from "../../src/store/gridStore";
import { useFlexStore } from "../../src/store/flexStore";
import { useModeStore, MODE_STORAGE_KEY } from "../../src/store/modeStore";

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
