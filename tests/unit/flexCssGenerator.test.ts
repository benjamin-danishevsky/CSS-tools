import { describe, it, expect } from "vitest";
import { generateFlexCSS } from "../../src/lib/flexCssGenerator";
import type { FlexItem, FlexState } from "../../src/types/flex";

function makeItem(overrides: Partial<FlexItem> = {}): FlexItem {
  return {
    id: "i1",
    label: "Item 1",
    color: "#000000",
    grow: 0,
    shrink: 1,
    basis: { value: 0, unit: "auto" },
    order: 0,
    ...overrides,
  };
}

function makeState(overrides: Partial<FlexState> = {}): FlexState {
  return {
    direction: "row",
    wrap: "nowrap",
    justifyContent: "flex-start",
    alignItems: "stretch",
    alignContent: "stretch",
    gap: { row: 8, column: 8 },
    items: [makeItem()],
    selectedItemId: null,
    ...overrides,
  };
}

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
    expect(generateFlexCSS(makeState())).toBe(
      `${containerCSS()}\n\n.item-1 {\n  flex: 0 1 auto;\n}`,
    );
  });

  it("emits the chosen direction and wrap", () => {
    const css = generateFlexCSS(
      makeState({ direction: "column-reverse", wrap: "wrap-reverse" }),
    );
    expect(css).toContain("  flex-direction: column-reverse;\n");
    expect(css).toContain("  flex-wrap: wrap-reverse;\n");
  });

  it("unequal gap emits row-gap and column-gap", () => {
    const css = generateFlexCSS(makeState({ gap: { row: 4, column: 12 } }));
    expect(css).toContain("  row-gap: 4px;\n  column-gap: 12px;\n");
    expect(css).not.toMatch(/^ {2}gap:/m);
  });

  it("non-default justify/align are emitted", () => {
    const css = generateFlexCSS(
      makeState({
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
    expect(generateFlexCSS(makeState(state))).toBe(containerCSS());
    expect(generateFlexCSS(makeState({ ...state, wrap: "wrap" }))).toBe(
      containerCSS("wrap", ["  align-content: center;"]),
    );
  });

  it("omits align-content when it is stretch even if wrapping", () => {
    expect(generateFlexCSS(makeState({ items: [], wrap: "wrap" }))).toBe(
      containerCSS("wrap"),
    );
  });

  it("item basis units", () => {
    const css = generateFlexCSS(
      makeState({
        items: [
          makeItem({ grow: 1, basis: { value: 200, unit: "px" } }),
          makeItem({ id: "i2", grow: 1, basis: { value: 50, unit: "%" } }),
        ],
      }),
    );
    expect(css).toContain(".item-1 {\n  flex: 1 1 200px;\n}");
    expect(css).toContain(".item-2 {\n  flex: 1 1 50%;\n}");
  });

  it("order and align-self only when set", () => {
    const css = generateFlexCSS(
      makeState({
        items: [
          makeItem({ order: 2, alignSelf: "flex-end" }),
          makeItem({ id: "i2" }),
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
    const css = generateFlexCSS(
      makeState({ items: [makeItem({ order: -1 })] }),
    );
    expect(css).toContain("  order: -1;\n");
  });

  it("no items", () => {
    const css = generateFlexCSS(makeState({ items: [] }));
    expect(css).toBe(containerCSS());
    expect(css).not.toContain(".item-");
  });

  it("matches the CLAUDE.md flex CSS output format exactly", () => {
    const css = generateFlexCSS(
      makeState({
        wrap: "wrap",
        gap: { row: 16, column: 16 },
        justifyContent: "space-between",
        items: [
          makeItem({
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
