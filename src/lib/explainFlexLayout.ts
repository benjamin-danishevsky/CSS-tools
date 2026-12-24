import type {
  FlexAlignContent,
  FlexAlignItems,
  FlexDirection,
  FlexItem,
  FlexJustifyContent,
  FlexState,
  FlexWrap,
} from "../types/flex";

/** What the explainer reads: a flexbox's settings and items (selection is ignored). */
type FlexLayout = Omit<FlexState, "selectedItemId">;

const DIRECTION_SENTENCES: Record<FlexDirection, string> = {
  row: "Items flow in a row, left to right.",
  "row-reverse": "Items flow in a row, right to left.",
  column: "Items flow in a column, top to bottom.",
  "column-reverse": "Items flow in a column, bottom to top.",
};

const WRAP_SENTENCES: Record<FlexWrap, string> = {
  nowrap: "Items stay on one line, even if they run out of room.",
  wrap: "Items wrap onto new lines when they run out of room.",
  "wrap-reverse":
    "Items wrap onto new lines, with new lines stacking in reverse.",
};

const JUSTIFY_PHRASES: Record<FlexJustifyContent, string> = {
  "flex-start": "items gather at the start of the flow",
  "flex-end": "items gather at the end of the flow",
  center: "items gather in the middle",
  "space-between": "spare space goes between items",
  "space-around": "spare space goes around each item",
  "space-evenly": "spare space is split equally between items and at both ends",
};

const ALIGN_ITEMS_PHRASES: Record<FlexAlignItems, string> = {
  "flex-start": "items sit at the start of their line",
  "flex-end": "items sit at the end of their line",
  center: "items are centered across their line",
  stretch: "items stretch to fill their line",
  baseline: "items line up by their text",
};

const ALIGN_CONTENT_PHRASES: Record<FlexAlignContent, string> = {
  "flex-start": "the lines gather at the start",
  "flex-end": "the lines gather at the end",
  center: "the lines gather in the middle",
  stretch: "the lines stretch to fill the container",
  "space-between": "spare space goes between lines",
  "space-around": "spare space goes around each line",
  "space-evenly": "spare space is split equally between lines and at both ends",
};

function describeGap({ direction, gap }: FlexLayout): string {
  if (gap.row === gap.column) {
    return `There is a ${gap.row}px gap between items.`;
  }
  // In a column, row-gap separates items and column-gap separates lines.
  const isRow = direction === "row" || direction === "row-reverse";
  const betweenItems = isRow ? gap.column : gap.row;
  const betweenLines = isRow ? gap.row : gap.column;
  return `There is a ${betweenItems}px gap between items and ${betweenLines}px between lines.`;
}

function describeAlignment(state: FlexLayout): string[] {
  const out: string[] = [];
  const { justifyContent, alignItems, alignContent, wrap } = state;
  if (justifyContent !== "flex-start") {
    out.push(
      `justify-content is ${justifyContent}: ${JUSTIFY_PHRASES[justifyContent]}.`,
    );
  }
  if (alignItems !== "stretch") {
    out.push(
      `align-items is ${alignItems}: ${ALIGN_ITEMS_PHRASES[alignItems]}.`,
    );
  }
  // align-content has no effect on a single-line (nowrap) container.
  if (wrap !== "nowrap" && alignContent !== "stretch") {
    out.push(
      `align-content is ${alignContent}: ${ALIGN_CONTENT_PHRASES[alignContent]}.`,
    );
  }
  return out;
}

function describeItem({ label, grow }: FlexItem): string {
  if (grow <= 0) return `"${label}" keeps its starting size and does not grow.`;
  const shares = grow === 1 ? "share" : "shares";
  return `"${label}" grows to take ${grow} ${shares} of the spare space.`;
}

/**
 * Turns the flexbox state into a list of plain-English sentences describing the
 * layout for someone who does not know CSS.
 *
 * @param state - The flexbox layout to describe.
 * @returns Sentences in order: direction, wrap, gap, non-default alignment,
 * then one per item (or an empty-state message).
 */
export function explainFlexLayout(state: FlexLayout): string[] {
  const items =
    state.items.length === 0
      ? ["No items yet — add one to see how flexbox arranges it."]
      : state.items.map(describeItem);

  return [
    DIRECTION_SENTENCES[state.direction],
    WRAP_SENTENCES[state.wrap],
    describeGap(state),
    ...describeAlignment(state),
    ...items,
  ];
}
