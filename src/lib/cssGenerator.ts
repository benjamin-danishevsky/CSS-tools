import type { GridState } from "../types/grid";
import { sizeToCSS } from "./formatSize";

export function generateCSS(state: GridState): string {
  const lines: string[] = [];

  lines.push(".container {");
  lines.push("  display: grid;");
  // An empty track list has no valid value; leaving the line out gives an
  // implicit grid, which is valid CSS.
  if (state.columns.length > 0) {
    lines.push(
      `  grid-template-columns: ${state.columns.map(sizeToCSS).join(" ")};`,
    );
  }
  if (state.rows.length > 0) {
    lines.push(`  grid-template-rows: ${state.rows.map(sizeToCSS).join(" ")};`);
  }

  const areas = state.gridTemplateAreas;
  if (areas) {
    lines.push("  grid-template-areas:");
    areas.forEach((row, i) => {
      const rowStr = `    "${row.join(" ")}"`;
      lines.push(i < areas.length - 1 ? rowStr : `${rowStr};`);
    });
  }

  if (state.gap.row === state.gap.column) {
    lines.push(`  gap: ${state.gap.row}px;`);
  } else {
    lines.push(`  row-gap: ${state.gap.row}px;`);
    lines.push(`  column-gap: ${state.gap.column}px;`);
  }

  if (state.justifyItems !== "stretch") {
    lines.push(`  justify-items: ${state.justifyItems};`);
  }
  if (state.alignItems !== "stretch") {
    lines.push(`  align-items: ${state.alignItems};`);
  }
  if (state.justifyContent !== "stretch") {
    lines.push(`  justify-content: ${state.justifyContent};`);
  }
  if (state.alignContent !== "stretch") {
    lines.push(`  align-content: ${state.alignContent};`);
  }

  lines.push("}");

  state.items.forEach((item, index) => {
    lines.push("");
    lines.push(`.item-${index + 1} {`);
    lines.push(
      `  grid-column: ${item.gridColumnStart} / ${item.gridColumnEnd};`,
    );
    lines.push(`  grid-row: ${item.gridRowStart} / ${item.gridRowEnd};`);

    if (item.justifySelf) {
      lines.push(`  justify-self: ${item.justifySelf};`);
    }
    if (item.alignSelf) {
      lines.push(`  align-self: ${item.alignSelf};`);
    }

    lines.push("}");
  });

  return lines.join("\n");
}
