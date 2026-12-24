/** Inline styles shared by the canvases and the read-only previews. */
import type { CSSProperties } from "react";
import type { FlexItem } from "../types/flex";
import type { GridItem } from "../types/grid";
import type {
  Container,
  ContainerKind,
  FlexContainer,
  GridContainer,
} from "../types/layout";
import { sizeToCSS } from "./formatSize";
import { textColorOn } from "./textColor";

const SELECTED_RING = "0 0 0 3px var(--color-accent), var(--shadow-md)";

export function gridContainerStyle(c: GridContainer): CSSProperties {
  const { row, column } = c.gap;
  const style: CSSProperties = {
    display: "grid",
    gridTemplateColumns: c.columns.map(sizeToCSS).join(" "),
    gridTemplateRows: c.rows.map(sizeToCSS).join(" "),
    gap: row === column ? `${row}px` : `${row}px ${column}px`,
  };
  // As in the exported CSS, the `stretch` default is left unwritten.
  if (c.justifyItems !== "stretch") style.justifyItems = c.justifyItems;
  if (c.alignItems !== "stretch") style.alignItems = c.alignItems;
  if (c.justifyContent !== "stretch") style.justifyContent = c.justifyContent;
  if (c.alignContent !== "stretch") style.alignContent = c.alignContent;
  return style;
}

export function flexContainerStyle(c: FlexContainer): CSSProperties {
  return {
    display: "flex",
    flexDirection: c.direction,
    flexWrap: c.wrap,
    justifyContent: c.justifyContent,
    alignItems: c.alignItems,
    alignContent: c.alignContent,
    gap: `${c.gap.row}px ${c.gap.column}px`,
  };
}

export function containerStyle(c: Container): CSSProperties {
  return c.kind === "grid" ? gridContainerStyle(c) : flexContainerStyle(c);
}

export function gridItemPlacement(item: GridItem): CSSProperties {
  const style: CSSProperties = {
    gridColumn: `${item.gridColumnStart} / ${item.gridColumnEnd}`,
    gridRow: `${item.gridRowStart} / ${item.gridRowEnd}`,
  };
  if (item.justifySelf) style.justifySelf = item.justifySelf;
  if (item.alignSelf) style.alignSelf = item.alignSelf;
  return style;
}

export function flexItemPlacement(item: FlexItem): CSSProperties {
  return {
    flex: `${item.grow} ${item.shrink} ${sizeToCSS(item.basis)}`,
    order: item.order,
    alignSelf: item.alignSelf,
  };
}

/** The look of an item without an inner container. */
export function plainItemChrome(
  color: string,
  selected: boolean,
  kind: ContainerKind,
): CSSProperties {
  const style: CSSProperties = {
    backgroundColor: color,
    color: textColorOn(color),
    borderRadius: "var(--radius-md)",
    padding: kind === "grid" ? "8px 12px" : "12px 16px",
    fontWeight: 600,
    fontSize: 13,
    boxShadow: selected ? SELECTED_RING : "var(--shadow-sm)",
  };
  // Flex items are buttons: setting `outline` would hide their focus ring.
  if (kind === "grid") {
    style.outline = selected ? "2px solid var(--color-accent-light)" : "none";
  }
  return style;
}

/**
 * The look of an item that holds a container. Nothing here takes layout space,
 * so the inner layout gets the item's full box, as in the exported CSS. The
 * item's colour is drawn by an overlay: see `containerOutlineStyle`.
 */
export function containerItemChrome(selected: boolean): CSSProperties {
  const style: CSSProperties = {
    padding: 0,
    position: "relative",
    backgroundColor: "var(--color-bg)",
    borderRadius: "var(--radius-md)",
  };
  if (selected) style.boxShadow = SELECTED_RING;
  return style;
}

/**
 * Canvas only, not exported: an item whose inner container is empty has no
 * content or padding, so it could collapse to nothing and be unclickable.
 */
export function emptyContainerMinSize(c: Container): CSSProperties {
  // Wide enough to read a short badge label.
  return c.items.length === 0 ? { minWidth: 72, minHeight: 40 } : {};
}

/**
 * An item's whole look on a canvas. A container item lays out its inner
 * container (with a minimum size while empty, and no text selection so a drag
 * does not highlight the preview); any other item is the plain coloured box.
 */
export function itemChrome(
  item: { color: string; inner?: Container },
  selected: boolean,
  kind: ContainerKind,
): CSSProperties {
  const { inner } = item;
  if (!inner) return plainItemChrome(item.color, selected, kind);
  return {
    ...containerStyle(inner),
    ...containerItemChrome(selected),
    ...emptyContainerMinSize(inner),
    userSelect: "none",
  };
}

/**
 * For an empty element inside a container item: its coloured edge, painted
 * above the inner items.
 */
export function containerOutlineStyle(color: string): CSSProperties {
  return {
    position: "absolute",
    inset: 0,
    border: `2px solid ${color}`,
    borderRadius: "var(--radius-md)",
    pointerEvents: "none",
    zIndex: 1,
  };
}
