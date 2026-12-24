import { describe, it, expect } from "vitest";
import { generatePageCSS } from "../../src/lib/pageOutput";
import type { FlexState } from "../../src/types/flex";
import { makeFlexItem, makeFlexState } from "../fixtures/flex";

/** The CSS for a flex page whose items hold no inner containers. */
const flexPageCSS = (state: FlexState) =>
  generatePageCSS({ kind: "flex", ...state });

/** The `.container` rule with no items and every optional line omitted. */
function containerCSS(wrap = "nowrap", extra: string[] = []): string {
  return [
    ".container {",
    "  display: flex;",
    "  flex-direction: row;",
    `  flex-wrap: ${wrap};`,
    "  gap: 8px;",
    ...extra,
    "}",
  ].join("\n");
}

describe("flexCssGenerator", () => {
  it("generates the default state", () => {
    expect(flexPageCSS(makeFlexState())).toBe(
      `${containerCSS()}\n\n.item-1 {\n  flex: 0 1 auto;\n}`,
    );
  });

  it("emits the chosen direction and wrap", () => {
    const css = flexPageCSS(
      makeFlexState({ direction: "column-reverse", wrap: "wrap-reverse" }),
    );
    expect(css).toContain("  flex-direction: column-reverse;\n");
    expect(css).toContain("  flex-wrap: wrap-reverse;\n");
  });

  it("unequal gap emits row-gap and column-gap", () => {
    const css = flexPageCSS(makeFlexState({ gap: { row: 4, column: 12 } }));
    expect(css).toContain("  row-gap: 4px;\n  column-gap: 12px;\n");
    expect(css).not.toMatch(/^ {2}gap:/m);
  });

  it("non-default justify/align are emitted", () => {
    const css = flexPageCSS(
      makeFlexState({
        items: [],
        justifyContent: "space-between",
        alignItems: "center",
      }),
    );
    expect(css).toBe(
      containerCSS("nowrap", [
        "  justify-content: space-between;",
        "  align-items: center;",
      ]),
    );
  });

  it("align-content omitted when nowrap, emitted when wrap", () => {
    const state = { items: [], alignContent: "center" as const };
    expect(flexPageCSS(makeFlexState(state))).toBe(containerCSS());
    expect(flexPageCSS(makeFlexState({ ...state, wrap: "wrap" }))).toBe(
      containerCSS("wrap", ["  align-content: center;"]),
    );
  });

  it("omits align-content when it is stretch even if wrapping", () => {
    expect(flexPageCSS(makeFlexState({ items: [], wrap: "wrap" }))).toBe(
      containerCSS("wrap"),
    );
  });

  it("item basis units", () => {
    const css = flexPageCSS(
      makeFlexState({
        items: [
          makeFlexItem({ grow: 1, basis: { value: 200, unit: "px" } }),
          makeFlexItem({ id: "i2", grow: 1, basis: { value: 50, unit: "%" } }),
        ],
      }),
    );
    expect(css).toContain(".item-1 {\n  flex: 1 1 200px;\n}");
    expect(css).toContain(".item-2 {\n  flex: 1 1 50%;\n}");
  });

  it("order and align-self only when set", () => {
    const css = flexPageCSS(
      makeFlexState({
        items: [
          makeFlexItem({ order: 2, alignSelf: "flex-end" }),
          makeFlexItem({ id: "i2" }),
        ],
      }),
    );
    expect(css).toBe(
      [
        containerCSS(),
        "",
        ".item-1 {",
        "  flex: 0 1 auto;",
        "  order: 2;",
        "  align-self: flex-end;",
        "}",
        "",
        ".item-2 {",
        "  flex: 0 1 auto;",
        "}",
      ].join("\n"),
    );
  });

  it("emits a negative order", () => {
    const css = flexPageCSS(
      makeFlexState({ items: [makeFlexItem({ order: -1 })] }),
    );
    expect(css).toContain("  order: -1;\n");
  });

  it("no items", () => {
    const css = flexPageCSS(makeFlexState({ items: [] }));
    expect(css).toBe(containerCSS());
    expect(css).not.toContain(".item-");
  });

  it("matches the CLAUDE.md flex CSS output format exactly", () => {
    const css = flexPageCSS(
      makeFlexState({
        wrap: "wrap",
        gap: { row: 16, column: 16 },
        justifyContent: "space-between",
        items: [
          makeFlexItem({
            grow: 1,
            shrink: 1,
            basis: { value: 200, unit: "px" },
            order: 2,
          }),
        ],
      }),
    );
    expect(css).toBe(
      [
        ".container {",
        "  display: flex;",
        "  flex-direction: row;",
        "  flex-wrap: wrap;",
        "  gap: 16px;",
        "  justify-content: space-between;",
        "}",
        "",
        ".item-1 {",
        "  flex: 1 1 200px;",
        "  order: 2;",
        "}",
      ].join("\n"),
    );
  });
});
