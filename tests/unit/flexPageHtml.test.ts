import { describe, it, expect } from "vitest";
import { generatePageHTML } from "../../src/lib/pageOutput";
import type { FlexState } from "../../src/types/flex";
import { makeFlexItem, makeFlexState } from "../fixtures/flex";

/** The HTML for a flex page whose items hold no inner containers. */
const flexPageHTML = (state: FlexState) =>
  generatePageHTML({ kind: "flex", ...state });

describe("flex page HTML", () => {
  it("numbers items by array position", () => {
    const state = makeFlexState({
      items: [
        makeFlexItem({ id: "b", label: "Second" }),
        makeFlexItem({ id: "a", label: "First" }),
      ],
    });
    expect(flexPageHTML(state)).toBe(
      '<div class="container">\n  <div class="item-1">Second</div>\n  <div class="item-2">First</div>\n</div>',
    );
  });

  it("escapes labels", () => {
    expect(
      flexPageHTML(
        makeFlexState({ items: [makeFlexItem({ id: "a", label: '<b>&"' })] }),
      ),
    ).toBe(
      '<div class="container">\n  <div class="item-1">&lt;b&gt;&amp;&quot;</div>\n</div>',
    );
  });

  it("no items", () => {
    expect(flexPageHTML(makeFlexState({ items: [] }))).toBe(
      '<div class="container">\n</div>',
    );
  });

  it("matches the CLAUDE.md HTML export format exactly", () => {
    const html = flexPageHTML(
      makeFlexState({
        items: [
          makeFlexItem({ id: "a", label: "Item 1" }),
          makeFlexItem({ id: "b", label: "Item 2" }),
        ],
      }),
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
