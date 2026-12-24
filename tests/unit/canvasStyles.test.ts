import { describe, it, expect } from "vitest";
import {
  containerItemChrome,
  containerOutlineStyle,
  containerStyle,
  flexContainerStyle,
  flexItemPlacement,
  gridContainerStyle,
  gridItemPlacement,
  itemChrome,
  plainItemChrome,
} from "../../src/lib/canvasStyles";
import type { FlexContainer, GridContainer } from "../../src/types/layout";

const RING = "0 0 0 3px var(--color-accent), var(--shadow-md)";

const grid: GridContainer = {
  kind: "grid",
  columns: [
    { id: "c1", value: 1, unit: "fr" },
    { id: "c2", value: 200, unit: "px" },
  ],
  rows: [{ id: "r1", value: 0, unit: "auto" }],
  gap: { row: 8, column: 8 },
  justifyItems: "stretch",
  alignItems: "stretch",
  justifyContent: "stretch",
  alignContent: "stretch",
  gridTemplateAreas: null,
  items: [],
};

const flex: FlexContainer = {
  kind: "flex",
  direction: "row-reverse",
  wrap: "wrap",
  justifyContent: "space-between",
  alignItems: "center",
  alignContent: "flex-end",
  gap: { row: 4, column: 12 },
  items: [],
};

describe("gridContainerStyle", () => {
  it("writes the display, tracks and a single-value gap", () => {
    expect(gridContainerStyle(grid)).toEqual({
      display: "grid",
      gridTemplateColumns: "1fr 200px",
      gridTemplateRows: "auto",
      gap: "8px",
    });
  });

  it("writes both gap values when they differ", () => {
    const style = gridContainerStyle({ ...grid, gap: { row: 0, column: 16 } });
    expect(style.gap).toBe("0px 16px");
  });

  it("writes alignment that differs from the stretch default", () => {
    const style = gridContainerStyle({
      ...grid,
      justifyItems: "center",
      alignItems: "end",
      justifyContent: "space-around",
      alignContent: "start",
    });
    expect(style).toMatchObject({
      justifyItems: "center",
      alignItems: "end",
      justifyContent: "space-around",
      alignContent: "start",
    });
  });

  it("gives empty track strings for empty track lists", () => {
    const style = gridContainerStyle({ ...grid, columns: [], rows: [] });
    expect(style.gridTemplateColumns).toBe("");
    expect(style.gridTemplateRows).toBe("");
  });
});

describe("flexContainerStyle", () => {
  it("writes the display, flow, alignment and gap", () => {
    expect(flexContainerStyle(flex)).toEqual({
      display: "flex",
      flexDirection: "row-reverse",
      flexWrap: "wrap",
      justifyContent: "space-between",
      alignItems: "center",
      alignContent: "flex-end",
      gap: "4px 12px",
    });
  });
});

describe("containerStyle", () => {
  it("picks the style function by kind", () => {
    expect(containerStyle(grid)).toEqual(gridContainerStyle(grid));
    expect(containerStyle(flex)).toEqual(flexContainerStyle(flex));
  });
});

describe("item placement", () => {
  it("places a grid item by line numbers", () => {
    expect(
      gridItemPlacement({
        id: "a",
        label: "A",
        color: "#000000",
        gridColumnStart: 1,
        gridColumnEnd: 3,
        gridRowStart: 2,
        gridRowEnd: 4,
      }),
    ).toEqual({ gridColumn: "1 / 3", gridRow: "2 / 4" });
  });

  it("writes a grid item's self-alignment when set, and omits it when not", () => {
    const item = {
      id: "a",
      label: "A",
      color: "#000000",
      gridColumnStart: 1,
      gridColumnEnd: 2,
      gridRowStart: 1,
      gridRowEnd: 2,
    };
    expect(
      gridItemPlacement({ ...item, justifySelf: "center", alignSelf: "end" }),
    ).toMatchObject({ justifySelf: "center", alignSelf: "end" });
    const unset = gridItemPlacement(item);
    expect(unset).not.toHaveProperty("justifySelf");
    expect(unset).not.toHaveProperty("alignSelf");
  });

  it("writes flex, order and align-self for a flex item", () => {
    const item = {
      id: "a",
      label: "A",
      color: "#000000",
      grow: 2,
      shrink: 0,
      basis: { value: 200, unit: "px" as const },
      order: -1,
      alignSelf: "baseline" as const,
    };
    expect(flexItemPlacement(item)).toEqual({
      flex: "2 0 200px",
      order: -1,
      alignSelf: "baseline",
    });
    expect(
      flexItemPlacement({
        ...item,
        basis: { value: 50, unit: "auto" },
        alignSelf: undefined,
      }).flex,
    ).toBe("2 0 auto");
  });
});

describe("plainItemChrome", () => {
  it("is today's grid item look", () => {
    expect(plainItemChrome("#ffffff", false, "grid")).toEqual({
      backgroundColor: "#ffffff",
      color: "#000",
      borderRadius: "var(--radius-md)",
      padding: "8px 12px",
      fontWeight: 600,
      fontSize: 13,
      boxShadow: "var(--shadow-sm)",
      outline: "none",
    });
  });

  it("rings a selected grid item", () => {
    expect(plainItemChrome("#000000", true, "grid")).toMatchObject({
      color: "#fff",
      boxShadow: RING,
      outline: "2px solid var(--color-accent-light)",
    });
  });

  it("uses flex padding and leaves outline unset so focus rings show", () => {
    const style = plainItemChrome("#ffffff", true, "flex");
    expect(style.padding).toBe("12px 16px");
    expect(style.boxShadow).toBe(RING);
    expect(style).not.toHaveProperty("outline");
  });
});

describe("containerItemChrome", () => {
  it("takes no layout space and leaves the colour to the overlay", () => {
    const style = containerItemChrome(false);
    expect(style).toEqual({
      padding: 0,
      position: "relative",
      backgroundColor: "var(--color-bg)",
      borderRadius: "var(--radius-md)",
    });
    expect(style).not.toHaveProperty("boxShadow");
    expect(style).not.toHaveProperty("border");
  });

  it("adds the selected ring as an outer shadow", () => {
    expect(containerItemChrome(true).boxShadow).toBe(RING);
  });
});

describe("itemChrome", () => {
  it("is the plain coloured box for an item without an inner container", () => {
    expect(itemChrome({ color: "#ff0000" }, true, "grid")).toEqual(
      plainItemChrome("#ff0000", true, "grid"),
    );
  });

  it("lays out a container item as its inner container, without text selection", () => {
    const inner: GridContainer = {
      ...grid,
      items: [
        {
          id: "i1",
          label: "A",
          color: "#00ff00",
          gridColumnStart: 1,
          gridColumnEnd: 2,
          gridRowStart: 1,
          gridRowEnd: 2,
        },
      ],
    };
    expect(itemChrome({ color: "#ff0000", inner }, false, "flex")).toEqual({
      ...containerStyle(inner),
      ...containerItemChrome(false),
      userSelect: "none",
    });
  });

  it("gives an empty inner container a minimum size so it stays clickable", () => {
    const style = itemChrome({ color: "#ff0000", inner: grid }, true, "grid");
    expect(style).toMatchObject({ minWidth: 72, minHeight: 40, boxShadow: RING });
  });
});

describe("containerOutlineStyle", () => {
  it("is an out-of-flow overlay above the inner items", () => {
    expect(containerOutlineStyle("#ff0000")).toEqual({
      position: "absolute",
      inset: 0,
      border: "2px solid #ff0000",
      borderRadius: "var(--radius-md)",
      pointerEvents: "none",
      zIndex: 1,
    });
  });
});
