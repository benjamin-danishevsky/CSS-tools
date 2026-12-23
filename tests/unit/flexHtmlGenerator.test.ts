import { describe, it, expect } from "vitest";
import { generateFlexHTML } from "../../src/lib/flexHtmlGenerator";
import type { FlexItem, FlexState } from "../../src/types/flex";

function makeItem(id: string, label: string): FlexItem {
  return {
    id,
    label,
    color: "#000000",
    grow: 0,
    shrink: 1,
    basis: { value: 0, unit: "auto" },
    order: 0,
  };
}

function makeState(items: FlexItem[]): FlexState {
  return {
    direction: "row",
    wrap: "nowrap",
    justifyContent: "flex-start",
    alignItems: "stretch",
    alignContent: "stretch",
    gap: { row: 8, column: 8 },
    items,
    selectedItemId: null,
  };
}

describe("flexHtmlGenerator", () => {
  it("numbers items by array position", () => {
    const state = makeState([makeItem("b", "Second"), makeItem("a", "First")]);
    expect(generateFlexHTML(state)).toBe(
      '<div class="container">\n  <div class="item-1">Second</div>\n  <div class="item-2">First</div>\n</div>',
    );
  });

  it("escapes labels", () => {
    expect(generateFlexHTML(makeState([makeItem("a", '<b>&"')]))).toBe(
      '<div class="container">\n  <div class="item-1">&lt;b&gt;&amp;&quot;</div>\n</div>',
    );
  });

  it("no items", () => {
    expect(generateFlexHTML(makeState([]))).toBe(
      '<div class="container">\n</div>',
    );
  });

  it("matches the CLAUDE.md HTML export format exactly", () => {
    const html = generateFlexHTML(
      makeState([makeItem("a", "Item 1"), makeItem("b", "Item 2")]),
    );
    expect(html).toBe(
      [
        '<div class="container">',
        '  <div class="item-1">Item 1</div>',
        '  <div class="item-2">Item 2</div>',
        "</div>",
      ].join("\n"),
    );
  });
});
