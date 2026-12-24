import { describe, it, expect } from "vitest";
import {
  addItem,
  addTrack,
  moveItem,
  removeItem,
  removeTrack,
  setAlignment,
  setFlexProperty,
  setGap,
  setGridTemplateAreas,
  updateAreaName,
  updateFlexItem,
  updateGridItem,
  updateTrack,
} from "../../src/lib/containerOps";
import { createIdSource } from "../../src/lib/idCounter";
import { ITEM_COLORS } from "../../src/lib/itemColors";
import type {
  Container,
  FlexContainer,
  GridContainer,
} from "../../src/types/layout";
import { makeGridItem, makeGridState } from "../fixtures/grid";
import { makeFlexItem, makeFlexState } from "../fixtures/flex";

const newIds = () => createIdSource({ item: "new-item-", track: "new-track-" });

function makeGrid(overrides: Partial<GridContainer> = {}): GridContainer {
  return { kind: "grid", ...makeGridState(), ...overrides };
}

function makeFlex(overrides: Partial<FlexContainer> = {}): FlexContainer {
  return {
    kind: "flex",
    ...makeFlexState(),
    items: [1, 2, 3].map((n) =>
      makeFlexItem({ id: `i${n}`, label: `Item ${n}` }),
    ),
    ...overrides,
  };
}

function asGrid(c: Container): GridContainer {
  if (c.kind !== "grid") throw new Error("expected a grid container");
  return c;
}

function asFlex(c: Container): FlexContainer {
  if (c.kind !== "flex") throw new Error("expected a flex container");
  return c;
}

const labels = (c: Container) => c.items.map((i) => i.label);

describe("tracks", () => {
  it.each(["columns", "rows"] as const)(
    "addTrack adds a 1fr track to %s by default, with an id from the source",
    (type) => {
      const next = asGrid(addTrack(makeGrid(), type, newIds()));
      expect(next[type]).toHaveLength(4);
      expect(next[type][3]).toEqual({
        id: "new-track-1",
        value: 1,
        unit: "fr",
      });
    },
  );

  it("addTrack uses the given value and unit, on that list only", () => {
    const next = asGrid(
      addTrack(makeGrid(), "rows", newIds(), { value: 50, unit: "%" }),
    );
    expect(next.rows[3]).toMatchObject({ value: 50, unit: "%" });
    expect(next.columns).toHaveLength(3);
  });

  it("removeTrack removes only from the given list", () => {
    const grid = makeGrid();
    expect(removeTrack(grid, "rows", "c1")).toBe(grid);
    const next = asGrid(removeTrack(grid, "columns", "c1"));
    expect(next.columns.map((c) => c.id)).toEqual(["c2", "c3"]);
    expect(next.rows).toBe(grid.rows);
  });

  it("updateTrack updates value and unit", () => {
    const next = asGrid(
      updateTrack(makeGrid(), "columns", "c1", { value: 200, unit: "px" }),
    );
    expect(next.columns[0]).toEqual({ id: "c1", value: 200, unit: "px" });
  });

  it("updateTrack updates a value only", () => {
    const next = asGrid(updateTrack(makeGrid(), "rows", "r1", { value: 2 }));
    expect(next.rows[0]).toEqual({ id: "r1", value: 2, unit: "fr" });
  });

  it.each([-3, NaN, Infinity])("updateTrack turns %s into 0", (value) => {
    const next = asGrid(
      updateTrack(makeGrid(), "columns", "c1", { value, unit: "px" }),
    );
    expect(next.columns[0]).toEqual({ id: "c1", value: 0, unit: "px" });
  });

  it("updateTrack keeps a valid fractional value", () => {
    const next = asGrid(
      updateTrack(makeGrid(), "columns", "c3", { value: 2.5 }),
    );
    expect(next.columns[2].value).toBe(2.5);
  });

  it("updateTrack leaves the value alone when only the unit changes", () => {
    const next = asGrid(
      updateTrack(makeGrid(), "columns", "c1", { unit: "auto" }),
    );
    expect(next.columns[0]).toEqual({ id: "c1", value: 1, unit: "auto" });
  });

  it("updateTrack returns the same object for a missing id or -0 on 0", () => {
    const grid = makeGrid();
    expect(updateTrack(grid, "columns", "missing", { value: 2 })).toBe(grid);
    const zero = updateTrack(grid, "columns", "c1", { value: 0 });
    expect(updateTrack(zero, "columns", "c1", { value: -0 })).toBe(zero);
  });
});

describe("setGap", () => {
  it.each([makeGrid(), makeFlex()])("updates one or both gaps ($kind)", (c) => {
    expect(setGap(c, { row: 16 }).gap).toEqual({ row: 16, column: 8 });
    expect(setGap(c, { column: 24 }).gap).toEqual({ row: 8, column: 24 });
    expect(setGap(c, { row: 12, column: 12 }).gap).toEqual({
      row: 12,
      column: 12,
    });
    expect(setGap(c, { row: 0, column: 12.5 }).gap).toEqual({
      row: 0,
      column: 12.5,
    });
  });

  it.each([makeGrid(), makeFlex()])("clamps bad input ($kind)", (c) => {
    expect(setGap(c, { row: -5 }).gap).toEqual({ row: 0, column: 8 });
    expect(setGap(c, { row: NaN, column: Infinity }).gap).toEqual({
      row: 0,
      column: 0,
    });
  });

  it("returns the same object when nothing changes, including -0", () => {
    const flex = makeFlex();
    expect(setGap(flex, {})).toBe(flex);
    const zero = setGap(makeGrid(), { row: 0 });
    expect(setGap(zero, { row: -0 })).toBe(zero);
  });
});

describe("addItem / removeItem", () => {
  it("adds a grid item spanning one cell", () => {
    const next = asGrid(addItem(makeGrid(), newIds()));
    expect(next.items).toEqual([
      {
        id: "new-item-1",
        label: "Item 1",
        color: ITEM_COLORS[0],
        gridColumnStart: 1,
        gridColumnEnd: 2,
        gridRowStart: 1,
        gridRowEnd: 2,
      },
    ]);
  });

  it("gives grid items unique ids, labels and palette colours", () => {
    const ids = newIds();
    const next = addItem(addItem(makeGrid(), ids), ids);
    expect(next.items.map((i) => i.id)).toEqual(["new-item-1", "new-item-2"]);
    expect(labels(next)).toEqual(["Item 1", "Item 2"]);
    expect(next.items.map((i) => i.color)).toEqual(ITEM_COLORS.slice(0, 2));
  });

  it('appends "Item 4" with flex 0 1 auto to a flex container', () => {
    const next = asFlex(addItem(makeFlex(), newIds()));
    expect(next.items).toHaveLength(4);
    expect(next.items[3]).toEqual({
      id: "new-item-1",
      label: "Item 4",
      color: ITEM_COLORS[3],
      grow: 0,
      shrink: 1,
      basis: { value: 0, unit: "auto" },
      order: 0,
    });
  });

  it("removes a grid item by id", () => {
    const grid = makeGrid({
      items: [makeGridItem({ id: "a" }), makeGridItem({ id: "b" })],
    });
    expect(removeItem(grid, "a").items.map((i) => i.id)).toEqual(["b"]);
    expect(removeItem(grid, "missing")).toBe(grid);
  });

  it("removes a flex item by id, down to an empty list", () => {
    let c: Container = makeFlex();
    expect(removeItem(c, "missing")).toBe(c);
    for (const id of ["i1", "i2", "i3"]) c = removeItem(c, id);
    expect(c.items).toEqual([]);
  });
});

describe("updateGridItem", () => {
  const grid = makeGrid({ items: [makeGridItem({ id: "a" })] });
  const update = (patch: Parameters<typeof updateGridItem>[2]) =>
    asGrid(updateGridItem(grid, "a", patch)).items[0];
  const spanOf = (patch: Parameters<typeof updateGridItem>[2]) => {
    const i = update(patch);
    return [i.gridColumnStart, i.gridColumnEnd, i.gridRowStart, i.gridRowEnd];
  };

  it("updates specific properties", () => {
    expect(update({ gridColumnEnd: 3, label: "Header" })).toMatchObject({
      gridColumnStart: 1,
      gridColumnEnd: 3,
      label: "Header",
    });
  });

  it("widens an empty column span to one track", () => {
    expect(spanOf({ gridColumnEnd: 1 })).toEqual([1, 2, 1, 2]);
  });

  it("swaps a reversed row span", () => {
    expect(spanOf({ gridRowStart: 4, gridRowEnd: 2 })).toEqual([1, 2, 2, 4]);
  });

  it("raises line 0 or a negative line to 1", () => {
    expect(
      spanOf({
        gridColumnStart: 0,
        gridColumnEnd: 3,
        gridRowStart: -2,
        gridRowEnd: -1,
      }),
    ).toEqual([1, 3, 1, 2]);
  });

  it("rounds a fractional line to an integer", () => {
    expect(spanOf({ gridColumnEnd: 2.6 })).toEqual([1, 3, 1, 2]);
  });

  it("ignores a non-finite line and keeps the current one", () => {
    expect(spanOf({ gridColumnEnd: NaN, gridRowEnd: Infinity })).toEqual([
      1, 2, 1, 2,
    ]);
  });

  it("keeps a valid span unchanged", () => {
    expect(
      spanOf({
        gridColumnStart: 2,
        gridColumnEnd: 4,
        gridRowStart: 3,
        gridRowEnd: 5,
      }),
    ).toEqual([2, 4, 3, 5]);
  });

  it("removes the key when a self alignment is cleared", () => {
    const set = updateGridItem(grid, "a", { alignSelf: "center" });
    const cleared = asGrid(
      updateGridItem(set, "a", { alignSelf: undefined }),
    ).items[0];
    expect("alignSelf" in cleared).toBe(false);
    expect(updateGridItem(grid, "a", { justifySelf: undefined })).toBe(grid);
  });
});

describe("setAlignment and template areas", () => {
  const areas = () => [
    ["header", "header"],
    ["sidebar", "main"],
  ];

  it("sets alignment properties", () => {
    expect(
      asGrid(setAlignment(makeGrid(), "justifyItems", "center")).justifyItems,
    ).toBe("center");
    expect(
      asGrid(setAlignment(makeGrid(), "alignContent", "space-between"))
        .alignContent,
    ).toBe("space-between");
  });

  it("returns the same object for an unchanged alignment or areas", () => {
    const grid = makeGrid({ gridTemplateAreas: areas() });
    expect(setAlignment(grid, "alignItems", "stretch")).toBe(grid);
    expect(setGridTemplateAreas(grid, areas())).toBe(grid);
    const none = makeGrid();
    expect(setGridTemplateAreas(none, null)).toBe(none);
  });

  it("sets and clears the areas matrix", () => {
    const set = asGrid(setGridTemplateAreas(makeGrid(), areas()));
    expect(set.gridTemplateAreas).toEqual(areas());
    expect(asGrid(setGridTemplateAreas(set, null)).gridTemplateAreas).toBeNull();
  });

  it("updateAreaName updates a specific cell", () => {
    const grid = makeGrid({ gridTemplateAreas: areas() });
    const next = asGrid(updateAreaName(grid, 0, 1, "nav"));
    expect(next.gridTemplateAreas).toEqual([
      ["header", "nav"],
      ["sidebar", "main"],
    ]);
  });

  it.each([
    ["a row past the end", 2, 0],
    ["a negative row", -1, 0],
    ["a column past the end", 0, 2],
    ["a negative column", 0, -1],
    ["a fractional row", 0.5, 0],
  ])("updateAreaName ignores %s", (_case, row, col) => {
    const grid = makeGrid({ gridTemplateAreas: areas() });
    expect(updateAreaName(grid, row, col, "nav")).toBe(grid);
  });

  it.each([
    ["an empty name", ""],
    ["a name starting with a digit", "2col"],
    ["a name with a space", "side bar"],
    ["a quoted name", '"main"'],
    ["two dots", ".."],
    ["the current name", "header"],
  ])("updateAreaName ignores %s", (_case, name) => {
    const grid = makeGrid({ gridTemplateAreas: areas() });
    expect(updateAreaName(grid, 0, 1, name)).toBe(grid);
  });

  it.each([".", "main-2", "_aside", "-x"])("updateAreaName accepts %j", (name) => {
    const grid = makeGrid({ gridTemplateAreas: areas() });
    expect(
      asGrid(updateAreaName(grid, 1, 0, name)).gridTemplateAreas![1][0],
    ).toBe(name);
  });

  it("updateAreaName does nothing without areas", () => {
    const grid = makeGrid();
    expect(updateAreaName(grid, 0, 0, "nav")).toBe(grid);
  });
});

describe("flex operations", () => {
  const update = (patch: Parameters<typeof updateFlexItem>[2]) =>
    asFlex(updateFlexItem(makeFlex(), "i1", patch)).items[0];

  it("setFlexProperty changes a container property", () => {
    const next = setFlexProperty(makeFlex(), "direction", "row-reverse");
    expect(
      asFlex(setFlexProperty(next, "alignItems", "baseline")),
    ).toMatchObject({ direction: "row-reverse", alignItems: "baseline" });
  });

  it("setFlexProperty returns the same object for the current value", () => {
    const flex = makeFlex();
    expect(setFlexProperty(flex, "wrap", "nowrap")).toBe(flex);
  });

  it("updateFlexItem stores the label as given", () => {
    expect(update({ label: "  " }).label).toBe("  ");
  });

  it("updateFlexItem clamps negative and NaN", () => {
    expect(
      update({ grow: -2, shrink: NaN, basis: { value: -10, unit: "px" } }),
    ).toMatchObject({ grow: 0, shrink: 0, basis: { value: 0, unit: "px" } });
  });

  it("updateFlexItem turns infinite values into 0", () => {
    expect(
      update({
        grow: Infinity,
        basis: { value: Infinity, unit: "%" },
        order: Infinity,
      }),
    ).toMatchObject({ grow: 0, basis: { value: 0, unit: "%" }, order: 0 });
  });

  it("updateFlexItem truncates order but keeps negatives", () => {
    expect(update({ order: -1.7 }).order).toBe(-1);
    expect(Object.is(update({ order: -0.5 }).order, 0)).toBe(true);
    expect(update({ order: NaN }).order).toBe(0);
  });

  it("updateFlexItem can set and clear alignSelf", () => {
    const set = updateFlexItem(makeFlex(), "i1", { alignSelf: "center" });
    expect(asFlex(set).items[0].alignSelf).toBe("center");
    const cleared = updateFlexItem(set, "i1", { alignSelf: undefined });
    expect("alignSelf" in cleared.items[0]).toBe(false);
  });

  it("updateFlexItem returns the same object when nothing changes", () => {
    const flex = makeFlex();
    expect(updateFlexItem(flex, "missing", { grow: 2 })).toBe(flex);
    expect(
      updateFlexItem(flex, "i1", {
        grow: -3,
        shrink: 1,
        basis: { value: 0, unit: "auto" },
      }),
    ).toBe(flex);
    expect(updateFlexItem(flex, "i1", { alignSelf: undefined })).toBe(flex);
  });

  it("moveItem reorders", () => {
    expect(labels(moveItem(makeFlex(), 0, 2))).toEqual([
      "Item 2",
      "Item 3",
      "Item 1",
    ]);
  });

  it.each([
    [1, 1],
    [0, 9],
    [-1, 0],
    [3, 0],
    [0.5, 1],
  ])("moveItem(%s, %s) returns the same object", (from, to) => {
    const flex = makeFlex();
    expect(moveItem(flex, from, to)).toBe(flex);
  });
});

describe("no-ops, container kinds and inner containers", () => {
  const ids = newIds();

  it("returns the same object for a no-op", () => {
    const grid = makeGrid();
    const flex = makeFlex();
    expect(setGap(grid, { row: grid.gap.row })).toBe(grid);
    expect(moveItem(flex, 1, 1)).toBe(flex);
    expect(updateGridItem(grid, "missing", { label: "x" })).toBe(grid);
  });

  it("ignores grid-only operations on a flex container", () => {
    const flex = makeFlex();
    expect(addTrack(flex, "columns", ids)).toBe(flex);
    expect(removeTrack(flex, "columns", "c1")).toBe(flex);
    expect(updateTrack(flex, "columns", "c1", { value: 2 })).toBe(flex);
    expect(updateGridItem(flex, "i1", { label: "x" })).toBe(flex);
    expect(setAlignment(flex, "alignItems", "center")).toBe(flex);
    expect(setGridTemplateAreas(flex, [["a"]])).toBe(flex);
    expect(updateAreaName(flex, 0, 0, "a")).toBe(flex);
  });

  it("ignores flex-only operations on a grid container", () => {
    const grid = makeGrid({
      items: [makeGridItem({ id: "a" }), makeGridItem({ id: "b" })],
    });
    expect(moveItem(grid, 0, 1)).toBe(grid);
    expect(setFlexProperty(grid, "alignItems", "center")).toBe(grid);
    expect(updateFlexItem(grid, "a", { label: "x" })).toBe(grid);
  });

  it("keeps an item's inner container through updates", () => {
    const gridWithInner = makeGrid({
      items: [{ ...makeGridItem({ id: "a" }), inner: makeFlex() }],
    });
    const next = updateGridItem(gridWithInner, "a", { label: "Header" });
    expect(next.items[0].inner).toBe(gridWithInner.items[0].inner);

    const flexWithInner = makeFlex({
      items: [{ ...makeFlexItem({ id: "a" }), inner: makeGrid() }],
    });
    const nextFlex = updateFlexItem(flexWithInner, "a", { grow: 2 });
    expect(nextFlex.items[0].inner).toBe(flexWithInner.items[0].inner);
  });
});
