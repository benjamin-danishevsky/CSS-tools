import { describe, it, expect } from "vitest";
import { generateCSS } from "../../src/lib/cssGenerator";
import { generateFlexCSS } from "../../src/lib/flexCssGenerator";
import { generateFlexHTML, generateHTML } from "../../src/lib/htmlGenerator";
import { explainLayout } from "../../src/lib/explainLayout";
import { explainFlexLayout } from "../../src/lib/explainFlexLayout";
import {
  explainPage,
  generatePageCSS,
  generatePageHTML,
  itemDisplayLabel,
} from "../../src/lib/pageOutput";
import type {
  FlexContainer,
  GridContainer,
  GridItemNode,
} from "../../src/types/layout";
import { makeGridItem, makeGridState, makeTrack } from "../fixtures/grid";
import { makeFlexItem, makeFlexState } from "../fixtures/flex";

function flex(overrides: Partial<FlexContainer> = {}): FlexContainer {
  return { kind: "flex", ...makeFlexState({ items: [] }), ...overrides };
}

function grid(overrides: Partial<GridContainer> = {}): GridContainer {
  return { kind: "grid", ...makeGridState(), ...overrides };
}

/** A grid page: item 1 (spanning two columns) holds `inner`, item 2 is plain. */
function page(
  inner: GridItemNode["inner"],
  header: Partial<GridItemNode> = {},
): GridContainer {
  return grid({
    items: [
      {
        ...makeGridItem({ label: "Header", gridColumnEnd: 3 }),
        inner,
        ...header,
      },
      makeGridItem({ id: "i2", label: "Main", gridRowStart: 2, gridRowEnd: 3 }),
    ],
  });
}

const navBar = () =>
  flex({
    justifyContent: "space-between",
    items: [
      makeFlexItem({ id: "n1", label: "Logo" }),
      makeFlexItem({ id: "n2", label: "Nav" }),
    ],
  });

describe("pages without inner containers", () => {
  const gridState = makeGridState({
    items: [makeGridItem({ label: "A", alignSelf: "center" })],
    gridTemplateAreas: [["a", "."]],
  });
  const flexState = makeFlexState();

  it("matches today's grid output", () => {
    const root = { kind: "grid" as const, ...gridState };
    expect(generatePageCSS(root)).toBe(generateCSS(gridState));
    expect(generatePageHTML(root)).toBe(generateHTML(gridState));
    expect(explainPage(root)).toEqual(explainLayout(gridState));
  });

  it("matches today's flex output", () => {
    const root = { kind: "flex" as const, ...flexState };
    expect(generatePageCSS(root)).toBe(generateFlexCSS(flexState));
    expect(generatePageHTML(root)).toBe(generateFlexHTML(flexState));
    expect(explainPage(root)).toEqual(explainFlexLayout(flexState));
  });
});

describe("generatePageCSS", () => {
  it("puts placement and container properties in one rule for a container item", () => {
    const css = generatePageCSS(page(navBar()));
    expect(css).toContain(
      ".item-1 {\n  grid-column: 1 / 3;\n  grid-row: 1 / 2;\n  display: flex;\n  flex-direction: row;\n  flex-wrap: nowrap;\n  gap: 8px;\n  justify-content: space-between;\n}",
    );
    expect(css).toContain(
      ".item-1-1 {\n  flex: 0 1 auto;\n}\n\n.item-1-2 {\n  flex: 0 1 auto;\n}\n\n.item-2 {",
    );
  });

  it("writes a grid inside a flex item", () => {
    const inner = grid({
      columns: [makeTrack({ id: "a" }), makeTrack({ id: "b" })],
      rows: [],
      items: [makeGridItem({ id: "g1" })],
    });
    const css = generatePageCSS(
      flex({
        items: [
          makeFlexItem(),
          { ...makeFlexItem({ id: "i2" }), inner },
        ],
      }),
    );
    expect(css).toContain(
      ".item-2 {\n  flex: 0 1 auto;\n  display: grid;\n  grid-template-columns: 1fr 1fr;\n  gap: 8px;\n}\n\n.item-2-1 {\n  grid-column: 1 / 2;\n  grid-row: 1 / 2;\n}",
    );
  });
});

describe("generatePageHTML", () => {
  it("nests the inner items in place of the label", () => {
    expect(generatePageHTML(page(navBar()))).toBe(
      '<div class="container">\n  <div class="item-1">\n    <div class="item-1-1">Logo</div>\n    <div class="item-1-2">Nav</div>\n  </div>\n  <div class="item-2">Main</div>\n</div>',
    );
  });

  it("escapes inner labels", () => {
    const inner = flex({ items: [makeFlexItem({ label: '<b>&"' })] });
    expect(generatePageHTML(page(inner))).toContain(
      '<div class="item-1-1">&lt;b&gt;&amp;&quot;</div>',
    );
  });
});

describe("an empty inner container", () => {
  it("still writes valid CSS and HTML", () => {
    const root = page(flex());
    const css = generatePageCSS(root);
    expect(css).toContain("  grid-row: 1 / 2;\n  display: flex;\n");
    expect(css).not.toContain(".item-1-1");
    expect(generatePageHTML(root)).toContain('\n  <div class="item-1"></div>\n');
  });
});

describe("explainPage", () => {
  it("explains each inner container after the page", () => {
    const root = page(navBar());
    expect(explainPage(root)).toEqual([
      ...explainLayout({ ...makeGridState(), items: root.items }),
      "Inside Header:",
      ...explainFlexLayout({ ...navBar(), selectedItemId: null }),
    ]);
  });

  it("explains a grid inside a flex item", () => {
    const inner = grid();
    const root = flex({
      items: [{ ...makeFlexItem({ label: "Cards" }), inner }],
    });
    expect(explainPage(root)).toEqual([
      ...explainFlexLayout({ ...root, selectedItemId: null }),
      "Inside Cards:",
      ...explainLayout(makeGridState()),
    ]);
  });

  it("uses 'Untitled item' for an empty label", () => {
    const sentences = explainPage(page(flex(), { label: "" }));
    expect(sentences).toContain("Inside Untitled item:");
    expect(sentences).not.toContain("Inside :");
  });
});

describe("itemDisplayLabel", () => {
  it("returns the label, or 'Untitled item' when empty", () => {
    expect(itemDisplayLabel("Header")).toBe("Header");
    expect(itemDisplayLabel("")).toBe("Untitled item");
  });
});
