import { describe, it, expect } from "vitest";
import { explainFlexLayout } from "../../src/lib/explainFlexLayout";
import type { FlexItem, FlexState } from "../../src/types/flex";

const makeItem = (overrides: Partial<FlexItem> = {}): FlexItem => ({
  id: "item-1",
  label: "A",
  color: "#000000",
  grow: 0,
  shrink: 1,
  basis: { value: 0, unit: "auto" },
  order: 0,
  ...overrides,
});

const makeState = (overrides: Partial<FlexState> = {}): FlexState => ({
  direction: "row",
  wrap: "nowrap",
  justifyContent: "flex-start",
  alignItems: "stretch",
  alignContent: "stretch",
  gap: { row: 8, column: 8 },
  items: [makeItem()],
  selectedItemId: null,
  ...overrides,
});

const EMPTY_MESSAGE = "No items yet — add one to see how flexbox arranges it.";

describe("explainFlexLayout", () => {
  it("explains the default state with exact sentences and nothing extra", () => {
    expect(explainFlexLayout(makeState())).toEqual([
      "Items flow in a row, left to right.",
      "Items stay on one line, even if they run out of room.",
      "There is a 8px gap between items.",
      '"A" keeps its starting size and does not grow.',
    ]);
  });

  it.each([
    ["row", "Items flow in a row, left to right."],
    ["row-reverse", "Items flow in a row, right to left."],
    ["column", "Items flow in a column, top to bottom."],
    ["column-reverse", "Items flow in a column, bottom to top."],
  ] as const)("describes direction %s", (direction, sentence) => {
    expect(explainFlexLayout(makeState({ direction }))[0]).toBe(sentence);
  });

  it.each([
    ["wrap", "Items wrap onto new lines when they run out of room."],
    [
      "wrap-reverse",
      "Items wrap onto new lines, with new lines stacking in reverse.",
    ],
  ] as const)("describes %s", (wrap, sentence) => {
    expect(explainFlexLayout(makeState({ wrap }))[1]).toBe(sentence);
  });

  it.each([
    ["row", "There is a 12px gap between items and 4px between lines."],
    ["row-reverse", "There is a 12px gap between items and 4px between lines."],
    ["column", "There is a 4px gap between items and 12px between lines."],
    [
      "column-reverse",
      "There is a 4px gap between items and 12px between lines.",
    ],
  ] as const)("describes unequal gaps for %s", (direction, sentence) => {
    const state = makeState({ direction, gap: { row: 4, column: 12 } });
    expect(explainFlexLayout(state)[2]).toBe(sentence);
  });

  it("names a non-default justify-content value", () => {
    const out = explainFlexLayout(makeState({ justifyContent: "center" }));
    expect(out).toHaveLength(5);
    expect(out[3]).toContain("justify-content");
    expect(out[3]).toContain("center");
  });

  it("names a non-default align-items value", () => {
    const out = explainFlexLayout(makeState({ alignItems: "baseline" }));
    expect(out).toHaveLength(5);
    expect(out[3]).toContain("align-items");
    expect(out[3]).toContain("baseline");
  });

  it("names a non-default align-content value when wrapping", () => {
    const out = explainFlexLayout(
      makeState({ wrap: "wrap", alignContent: "space-between" }),
    );
    expect(out).toHaveLength(5);
    expect(out[3]).toContain("align-content");
    expect(out[3]).toContain("space-between");
  });

  it("says justify-content space-evenly splits spare space equally", () => {
    const out = explainFlexLayout(
      makeState({ justifyContent: "space-evenly" }),
    );
    expect(out[3]).toBe(
      "justify-content is space-evenly: spare space is split equally between items and at both ends.",
    );
  });

  it("says align-content space-evenly splits spare space equally", () => {
    const out = explainFlexLayout(
      makeState({ wrap: "wrap", alignContent: "space-evenly" }),
    );
    expect(out[3]).toBe(
      "align-content is space-evenly: spare space is split equally between lines and at both ends.",
    );
  });

  it("ignores align-content when items cannot wrap", () => {
    const out = explainFlexLayout(makeState({ alignContent: "center" }));
    expect(out).toHaveLength(4);
    expect(out.join(" ")).not.toContain("align-content");
  });

  it("describes each item by its grow value, in order", () => {
    const items = [
      makeItem({ grow: 2 }),
      makeItem({ id: "item-2", label: "B" }),
    ];
    expect(explainFlexLayout(makeState({ items })).slice(3)).toEqual([
      '"A" grows to take 2 shares of the spare space.',
      '"B" keeps its starting size and does not grow.',
    ]);
  });

  it.each([
    [1, "1 share"],
    [0.5, "0.5 shares"],
    [3, "3 shares"],
  ])("pluralises the shares for grow %s", (grow, shares) => {
    const out = explainFlexLayout(makeState({ items: [makeItem({ grow })] }));
    expect(out.at(-1)).toBe(`"A" grows to take ${shares} of the spare space.`);
  });

  it("ends with the empty message when there are no items", () => {
    const out = explainFlexLayout(makeState({ items: [] }));
    expect(out.at(-1)).toBe(EMPTY_MESSAGE);
    expect(out).toHaveLength(4);
  });
});
