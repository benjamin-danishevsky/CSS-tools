import { describe, it, expect } from "vitest";
import { generatePageCSS } from "../../src/lib/pageOutput";
import type { GridState } from "../../src/types/grid";
import { makeGridItem, makeGridState, makeTrack } from "../fixtures/grid";

/** The layout most tests here use: 1fr 2fr 1fr by auto 1fr auto, 16px gaps. */
function makeState(overrides: Partial<GridState> = {}): GridState {
  const auto = (id: string) => makeTrack({ id, value: 0, unit: "auto" });
  return makeGridState({
    columns: [
      makeTrack({ id: "c1" }),
      makeTrack({ id: "c2", value: 2 }),
      makeTrack({ id: "c3" }),
    ],
    rows: [auto("r1"), makeTrack({ id: "r2" }), auto("r3")],
    gap: { row: 16, column: 16 },
    ...overrides,
  });
}

/** The CSS for a grid page whose items hold no inner containers. */
const gridPageCSS = (state: GridState) =>
  generatePageCSS({ kind: "grid", ...state });

describe("cssGenerator", () => {
  it("generates basic container CSS", () => {
    const css = gridPageCSS(makeState());
    expect(css).toContain("display: grid;");
    expect(css).toContain("grid-template-columns: 1fr 2fr 1fr;");
    expect(css).toContain("grid-template-rows: auto 1fr auto;");
    expect(css).toContain("gap: 16px;");
  });

  it("uses separate row/column gap when they differ", () => {
    const css = gridPageCSS(makeState({ gap: { row: 8, column: 16 } }));
    expect(css).toContain("row-gap: 8px;");
    expect(css).toContain("column-gap: 16px;");
    expect(css).not.toMatch(/^\s+gap:/m);
  });

  it("includes alignment properties when not stretch", () => {
    const css = gridPageCSS(
      makeState({ justifyItems: "center", alignItems: "start" }),
    );
    expect(css).toContain("justify-items: center;");
    expect(css).toContain("align-items: start;");
  });

  it("omits alignment properties when stretch (default)", () => {
    const css = gridPageCSS(makeState());
    expect(css).not.toContain("justify-items:");
    expect(css).not.toContain("align-items:");
    expect(css).not.toContain("justify-content:");
    expect(css).not.toContain("align-content:");
  });

  it("generates item rules with grid-column and grid-row", () => {
    const css = gridPageCSS(
      makeState({
        items: [
          makeGridItem({
            id: "1",
            label: "Header",
            color: "#ff0000",
            gridColumnEnd: 4,
          }),
        ],
      }),
    );
    expect(css).toContain(".item-1");
    expect(css).toContain("grid-column: 1 / 4;");
    expect(css).toContain("grid-row: 1 / 2;");
  });

  it("includes item self-alignment when set", () => {
    const css = gridPageCSS(
      makeState({
        items: [
          makeGridItem({
            id: "1",
            label: "Box",
            color: "#ff0000",
            justifySelf: "center",
            alignSelf: "end",
          }),
        ],
      }),
    );
    expect(css).toContain("justify-self: center;");
    expect(css).toContain("align-self: end;");
  });

  it("omits item self-alignment when not set", () => {
    const css = gridPageCSS(
      makeState({
        items: [makeGridItem({ id: "1", label: "Box", color: "#ff0000" })],
      }),
    );
    expect(css).not.toContain("justify-self:");
    expect(css).not.toContain("align-self:");
  });

  it("generates multiple item rules numbered sequentially", () => {
    const css = gridPageCSS(
      makeState({
        items: [
          makeGridItem({ id: "a", label: "A", color: "#ff0000" }),
          makeGridItem({
            id: "b",
            label: "B",
            color: "#00ff00",
            gridColumnStart: 2,
            gridColumnEnd: 3,
          }),
        ],
      }),
    );
    expect(css).toContain(".item-1");
    expect(css).toContain(".item-2");
  });

  it("includes grid-template-areas when set", () => {
    const css = gridPageCSS(
      makeState({
        gridTemplateAreas: [
          ["header", "header", "header"],
          ["sidebar", "main", "main"],
          ["footer", "footer", "footer"],
        ],
      }),
    );
    expect(css).toContain("grid-template-areas:");
    expect(css).toContain('"header header header"');
    expect(css).toContain('"sidebar main main"');
    expect(css).toContain('"footer footer footer"');
  });

  it("omits grid-template-areas when null", () => {
    const css = gridPageCSS(makeState());
    expect(css).not.toContain("grid-template-areas");
  });

  it("wraps output in .container selector", () => {
    const css = gridPageCSS(makeState());
    expect(css).toMatch(/^\.container\s*\{/);
  });

  it("handles px-only columns", () => {
    const css = gridPageCSS(
      makeState({
        columns: [
          { id: "1", value: 200, unit: "px" },
          { id: "2", value: 300, unit: "px" },
        ],
      }),
    );
    expect(css).toContain("grid-template-columns: 200px 300px;");
  });

  it("writes grid-template-areas exactly as the CLAUDE.md format", () => {
    const css = gridPageCSS(
      makeState({
        gridTemplateAreas: [
          ["header", "header", "header"],
          ["sidebar", "main", "main"],
          ["footer", "footer", "footer"],
        ],
      }),
    );
    expect(css).toContain(
      [
        "  grid-template-rows: auto 1fr auto;",
        "  grid-template-areas:",
        '    "header header header"',
        '    "sidebar main main"',
        '    "footer footer footer";',
        "  gap: 16px;",
      ].join("\n"),
    );
  });

  it("leaves out an empty track list instead of writing invalid CSS", () => {
    const css = gridPageCSS(makeState({ columns: [], rows: [] }));
    expect(css).not.toContain("grid-template-columns");
    expect(css).not.toContain("grid-template-rows");
    expect(css).not.toMatch(/:\s*;/);
  });
});
