import { describe, it, expect } from "vitest";
import { generatePageHTML } from "../../src/lib/pageOutput";
import type { GridState, GridItem } from "../../src/types/grid";
import { makeGridItem, makeGridState, makeTrack } from "../fixtures/grid";

/** The HTML for a grid page whose items hold no inner containers. */
const gridPageHTML = (state: GridState) =>
  generatePageHTML({ kind: "grid", ...state });

/** Two 1fr columns, one row, holding `items`. */
function makeState(items: GridItem[] = []): GridState {
  return makeGridState({
    columns: [makeTrack({ id: "c1" }), makeTrack({ id: "c2" })],
    rows: [makeTrack({ id: "r1" })],
    items,
  });
}

describe("htmlGenerator", () => {
  it("wraps output in a container div", () => {
    const html = gridPageHTML(makeState());
    expect(html).toContain('<div class="container">');
    expect(html).toContain("</div>");
  });

  it("renders one div per item", () => {
    const html = gridPageHTML(
      makeState([
        makeGridItem({ id: "a", label: "Header" }),
        makeGridItem({ id: "b", label: "Main" }),
      ]),
    );
    expect(html).toContain('<div class="item-1">Header</div>');
    expect(html).toContain('<div class="item-2">Main</div>');
  });

  it("numbers item classes sequentially matching the CSS", () => {
    const html = gridPageHTML(
      makeState([
        makeGridItem({ id: "a", label: "A" }),
        makeGridItem({ id: "b", label: "B" }),
        makeGridItem({ id: "c", label: "C" }),
      ]),
    );
    expect(html).toContain('class="item-1"');
    expect(html).toContain('class="item-2"');
    expect(html).toContain('class="item-3"');
  });

  it("uses the item label as text content", () => {
    const html = gridPageHTML(makeState([makeGridItem({ label: "Sidebar" })]));
    expect(html).toContain(">Sidebar</div>");
  });

  it("indents item divs by two spaces", () => {
    const html = gridPageHTML(makeState([makeGridItem({ label: "Item 1" })]));
    expect(html).toContain('\n  <div class="item-1">Item 1</div>');
  });

  it("produces an empty container when there are no items", () => {
    const html = gridPageHTML(makeState([]));
    expect(html).toContain('<div class="container">');
    expect(html).not.toContain("item-");
  });

  it("escapes HTML special characters in labels", () => {
    const html = gridPageHTML(
      makeState([makeGridItem({ label: "<script>alert(1)</script>" })]),
    );
    expect(html).not.toContain("<script>alert(1)</script>");
    expect(html).toContain("&lt;script&gt;");
  });

  it("escapes ampersands in labels", () => {
    const html = gridPageHTML(
      makeState([makeGridItem({ label: "Tom & Jerry" })]),
    );
    expect(html).toContain("Tom &amp; Jerry");
  });

  it("matches the CLAUDE.md HTML export format exactly", () => {
    const html = gridPageHTML(
      makeState([
        makeGridItem({ id: "i1", label: "Item 1" }),
        makeGridItem({ id: "i2", label: "Item 2" }),
      ]),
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
