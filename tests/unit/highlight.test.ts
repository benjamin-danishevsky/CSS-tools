import { createElement } from "react";
import { render } from "@testing-library/react";
import { describe, it, expect } from "vitest";
import { highlightCSS } from "../../src/components/CodePanel/highlight";
import { generateCSS } from "../../src/lib/cssGenerator";
import { generateFlexCSS } from "../../src/lib/flexCssGenerator";
import { makeFlexItem, makeFlexState } from "../fixtures/flex";
import { makeGridItem, makeGridState } from "../fixtures/grid";

/** Renders the highlighted CSS; returns its text and `[kind, text]` tokens. */
function highlight(css: string) {
  const { container } = render(createElement("pre", null, highlightCSS(css)));
  const spans = [...container.querySelectorAll<HTMLElement>("[data-token]")];
  return {
    text: container.textContent,
    spans,
    tokens: spans.map((s) => [s.dataset.token, s.textContent?.trim()]),
  };
}

describe("highlightCSS", () => {
  it("marks the selector, properties, values and punctuation", () => {
    const css = ".container {\n  display: grid;\n}";
    const { tokens, text } = highlight(css);
    expect(tokens).toEqual([
      ["selector", ".container"],
      ["punctuation", "{"],
      ["property", "display"],
      ["punctuation", ":"],
      ["value", "grid"],
      ["punctuation", ";"],
      ["punctuation", "}"],
    ]);
    expect(text).toBe(css);
  });

  it("colours each token with its kind's theme variable", () => {
    const { spans } = highlight(".a {\n  gap: 8px;\n}");
    expect(spans.length).toBeGreaterThan(0);
    for (const span of spans) {
      expect(span.style.color).toBe(
        `var(--color-syntax-${span.dataset.token})`,
      );
    }
  });

  it("splits a declaration at the first colon only", () => {
    const css = "  background: url(http://example.com/a.png);";
    const { tokens, text } = highlight(css);
    expect(tokens).toEqual([
      ["property", "background"],
      ["punctuation", ":"],
      ["value", "url(http://example.com/a.png)"],
      ["punctuation", ";"],
    ]);
    expect(text).toBe(css);
  });

  it("treats a selector containing a colon as a selector", () => {
    expect(highlight(".item-1:hover {").tokens).toEqual([
      ["selector", ".item-1:hover"],
      ["punctuation", "{"],
    ]);
  });

  it("marks a quoted grid-template-areas row as one value", () => {
    const css = '  grid-template-areas:\n    "header header"\n    "a: b"';
    const { tokens, text } = highlight(css);
    expect(tokens).toEqual([
      ["property", "grid-template-areas"],
      ["punctuation", ":"],
      ["value", '"header header"'],
      ["value", '"a: b"'],
    ]);
    expect(text).toBe(css);
  });

  it("marks a declaration without a semicolon", () => {
    expect(highlight("  order: 2").tokens).toEqual([
      ["property", "order"],
      ["punctuation", ":"],
      ["value", "2"],
    ]);
  });

  it("renders nothing for empty input", () => {
    const { tokens, text } = highlight("");
    expect(tokens).toEqual([]);
    expect(text).toBe("");
  });

  it("leaves text that is not CSS unmarked and unchanged", () => {
    const { tokens, text } = highlight("<b>not css</b>\n");
    expect(tokens).toEqual([]);
    expect(text).toBe("<b>not css</b>\n");
  });

  it.each([
    [
      "grid",
      generateCSS(
        makeGridState({
          gap: { row: 4, column: 8 },
          gridTemplateAreas: [
            ["header", "header", "header"],
            [".", "main", "main"],
          ],
          items: [makeGridItem({ alignSelf: "center" })],
        }),
      ),
    ],
    [
      "flex",
      generateFlexCSS(
        makeFlexState({
          wrap: "wrap",
          items: [makeFlexItem({ order: -1 }), makeFlexItem({ id: "i2" })],
        }),
      ),
    ],
  ])("keeps the text of generated %s CSS exactly", (_name, css) => {
    expect(highlight(css).text).toBe(css);
  });
});
