import type { GridItem } from "../types/grid";
import type { GridContainer } from "../types/layout";
import { sizeToCSS } from "./formatSize";

/** `gap` when both gaps match, otherwise `row-gap` and `column-gap`. Shared by grid and flex. */
export function gapDeclarations(gap: { row: number; column: number }): string[] {
  return gap.row === gap.column
    ? [`  gap: ${gap.row}px;`]
    : [`  row-gap: ${gap.row}px;`, `  column-gap: ${gap.column}px;`];
}

/** The `.container` declarations of a grid, one `  prop: value;` per line. */
export function gridContainerDeclarations(
  c: Omit<GridContainer, "kind" | "items">,
): string[] {
  const lines: string[] = ["  display: grid;"];
  // An empty track list has no valid value; leaving the line out gives an
  // implicit grid, which is valid CSS.
  if (c.columns.length > 0) {
    lines.push(
      `  grid-template-columns: ${c.columns.map(sizeToCSS).join(" ")};`,
    );
  }
  if (c.rows.length > 0) {
    lines.push(`  grid-template-rows: ${c.rows.map(sizeToCSS).join(" ")};`);
  }

  const areas = c.gridTemplateAreas;
  if (areas) {
    lines.push("  grid-template-areas:");
    areas.forEach((row, i) => {
      const rowStr = `    "${row.join(" ")}"`;
      lines.push(i < areas.length - 1 ? rowStr : `${rowStr};`);
    });
  }

  lines.push(...gapDeclarations(c.gap));

  if (c.justifyItems !== "stretch") {
    lines.push(`  justify-items: ${c.justifyItems};`);
  }
  if (c.alignItems !== "stretch") {
    lines.push(`  align-items: ${c.alignItems};`);
  }
  if (c.justifyContent !== "stretch") {
    lines.push(`  justify-content: ${c.justifyContent};`);
  }
  if (c.alignContent !== "stretch") {
    lines.push(`  align-content: ${c.alignContent};`);
  }

  return lines;
}

/** The declarations that place one item on a grid. */
export function gridItemDeclarations(item: GridItem): string[] {
  const lines: string[] = [
    `  grid-column: ${item.gridColumnStart} / ${item.gridColumnEnd};`,
    `  grid-row: ${item.gridRowStart} / ${item.gridRowEnd};`,
  ];

  if (item.justifySelf) {
    lines.push(`  justify-self: ${item.justifySelf};`);
  }
  if (item.alignSelf) {
    lines.push(`  align-self: ${item.alignSelf};`);
  }

  return lines;
}
