export type TermKey =
  | "units"
  | "gap"
  | "justify-items"
  | "align-items"
  | "justify-content"
  | "align-content"
  | "grid-lines"
  | "self-align"
  | "flex-direction"
  | "flex-wrap"
  | "flex-grow"
  | "flex-shrink"
  | "flex-basis"
  | "order"
  | "flex-justify-content"
  | "flex-align-items"
  | "flex-align-content"
  | "flex-gap"
  | "flex-align-self";

export interface GlossaryEntry {
  /** Display name shown as the tooltip heading. */
  term: string;
  /** One-line, jargon-free definition. */
  short: string;
}

export const GLOSSARY: Record<TermKey, GlossaryEntry> = {
  units: {
    term: "Sizing units",
    short:
      "fr = a flexible share of the leftover space · px = a fixed size in pixels · % = a share of the container · auto = just big enough to fit its content.",
  },
  gap: {
    term: "Gap",
    short: "The empty space between grid cells, measured in pixels.",
  },
  "justify-items": {
    term: "justify-items",
    short:
      "Positions every item horizontally inside its cell — left, right, center, or stretch to fill the width.",
  },
  "align-items": {
    term: "align-items",
    short:
      "Positions every item vertically inside its cell — top, bottom, center, or stretch to fill the height.",
  },
  "justify-content": {
    term: "justify-content",
    short:
      "When the whole grid is narrower than the container, this positions it horizontally (and can spread the columns apart).",
  },
  "align-content": {
    term: "align-content",
    short:
      "When the whole grid is shorter than the container, this positions it vertically (and can spread the rows apart).",
  },
  "grid-lines": {
    term: "Grid lines & spans",
    short:
      "Grid lines are numbered starting at 1. An item runs from a start line to an end line — for example 1 to 3 spans the two tracks in between.",
  },
  "self-align": {
    term: "justify-self / align-self",
    short:
      "Overrides the container's alignment for this one item — horizontally (justify-self) and vertically (align-self).",
  },
  "flex-direction": {
    term: "flex-direction",
    short:
      "Which way items flow: across in a row or down in a column, forwards or in reverse.",
  },
  "flex-wrap": {
    term: "flex-wrap",
    short:
      "Whether items stay squeezed on one line or move onto new lines when they run out of room.",
  },
  "flex-grow": {
    term: "flex-grow",
    short:
      "How big a share of the spare space this item takes. 0 means it does not grow.",
  },
  "flex-shrink": {
    term: "flex-shrink",
    short:
      "How readily this item gets smaller when space is tight. 0 means it does not shrink.",
  },
  "flex-basis": {
    term: "flex-basis",
    short:
      "The item’s starting size along the flow, before it grows or shrinks. auto = based on its content.",
  },
  order: {
    term: "order",
    short:
      "Changes where an item appears without changing the HTML. Lower numbers come first; the default is 0.",
  },
  "flex-justify-content": {
    term: "justify-content",
    short:
      "Positions items along the direction they flow — at the start, end, center, or spread apart.",
  },
  "flex-align-items": {
    term: "align-items",
    short:
      "Positions items across the flow (up and down in a row, side to side in a column).",
  },
  "flex-align-content": {
    term: "align-content",
    short:
      "When items wrap onto several lines, this positions or spreads the lines. No effect without wrapping.",
  },
  "flex-gap": {
    term: "Gap",
    short:
      "The empty space between items, and between lines when they wrap, measured in pixels.",
  },
  "flex-align-self": {
    term: "align-self",
    short: "Overrides align-items for this one item only.",
  },
};
