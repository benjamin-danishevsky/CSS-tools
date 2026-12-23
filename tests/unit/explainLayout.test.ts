import { describe, it, expect } from "vitest";
import { explainLayout } from "../../src/lib/explainLayout";
import type { GridState, GridItem } from "../../src/types/grid";
import { makeGridItem, makeGridState } from "../fixtures/grid";

function item(overrides: Partial<GridItem> = {}): GridItem {
  return makeGridItem({ label: "Box", color: "#000", ...overrides });
}

function joined(state: GridState): string {
  return explainLayout(state).join(" ");
}

describe("explainLayout", () => {
  it("returns an array of sentences", () => {
    const result = explainLayout(makeGridState());
    expect(Array.isArray(result)).toBe(true);
    expect(result.length).toBeGreaterThan(0);
  });

  it("summarizes equal columns and rows", () => {
    const text = joined(makeGridState());
    expect(text).toContain("3 equal columns");
    expect(text).toContain("3 equal rows");
  });

  it("describes mixed column sizes in plain language", () => {
    const text = joined(
      makeGridState({
        columns: [
          { id: "a", value: 200, unit: "px" },
          { id: "b", value: 1, unit: "fr" },
          { id: "c", value: 1, unit: "fr" },
        ],
      }),
    );
    expect(text).toContain("3 columns");
    expect(text).toContain("200px");
    expect(text.toLowerCase()).toContain("fixed");
    expect(text.toLowerCase()).toContain("leftover space");
  });

  it("describes a uniform gap", () => {
    expect(joined(makeGridState({ gap: { row: 16, column: 16 } }))).toContain(
      "16px gap between cells",
    );
  });

  it("describes an asymmetric gap", () => {
    const text = joined(makeGridState({ gap: { row: 8, column: 20 } }));
    expect(text).toContain("between rows");
    expect(text).toContain("between columns");
  });

  it("omits alignment sentences when everything is the default stretch", () => {
    const text = joined(makeGridState());
    expect(text.toLowerCase()).not.toContain("aligned");
  });

  it("explains non-default item alignment", () => {
    const text = joined(makeGridState({ justifyItems: "center" }));
    expect(text.toLowerCase()).toContain("centered");
  });

  it("explains container content alignment", () => {
    const text = joined(makeGridState({ justifyContent: "space-between" }));
    expect(text.toLowerCase()).toContain("horizontally");
  });

  it("notes when there are no items yet", () => {
    expect(joined(makeGridState()).toLowerCase()).toContain("no items");
  });

  it("describes a spanning item using cell numbers, not line numbers", () => {
    const text = joined(
      makeGridState({
        items: [
          item({
            label: "Header",
            gridColumnStart: 1,
            gridColumnEnd: 4,
            gridRowStart: 1,
            gridRowEnd: 2,
          }),
        ],
      }),
    );
    // grid-column 1 / 4 covers columns 1–3, grid-row 1 / 2 covers row 1.
    expect(text).toContain("Header");
    expect(text).toContain("columns 1–3");
    expect(text).toContain("row 1");
  });

  it("describes a single-cell item without a range", () => {
    const text = joined(makeGridState({ items: [item({ label: "Cell" })] }));
    expect(text).toContain("column 1");
    expect(text).toContain("row 1");
    expect(text).not.toContain("columns 1–1");
  });

  it("mentions named areas when present", () => {
    const text = joined(
      makeGridState({
        gridTemplateAreas: [
          ["header", "header"],
          ["main", "main"],
        ],
      }),
    );
    expect(text.toLowerCase()).toContain("named areas");
    expect(text).toContain("header");
  });

  it("does not list empty cells (.) as a named area", () => {
    const text = joined(
      makeGridState({
        gridTemplateAreas: [
          ["header", "header"],
          [".", "main"],
        ],
      }),
    );
    expect(text).toContain(
      "Named areas are used, so items can be placed by name: header, main.",
    );
  });

  it("treats any run of dots (..) as an empty cell, like CSS does", () => {
    const text = joined(
      makeGridState({
        gridTemplateAreas: [
          ["header", ".."],
          ["...", "main"],
        ],
      }),
    );
    expect(text).toContain(
      "Named areas are used, so items can be placed by name: header, main.",
    );
  });

  it("leaves out the named-areas sentence when every cell is empty", () => {
    const text = joined(
      makeGridState({
        gridTemplateAreas: [
          [".", "."],
          ["..", "."],
        ],
      }),
    );
    expect(text.toLowerCase()).not.toContain("named areas");
  });

  it("describes a grid with no columns or rows without crashing", () => {
    const text = joined(makeGridState({ columns: [], rows: [] }));
    expect(text).toContain("No columns are defined");
    expect(text).toContain("No rows are defined");
  });
});
