import type { FlexBasis, FlexState } from "../types/flex";

function basisToCSS(basis: FlexBasis): string {
  if (basis.unit === "auto") return "auto";
  return `${basis.value}${basis.unit}`;
}

/**
 * Builds copy-pasteable CSS for a flex layout. Items are named `.item-N`
 * by array position. Properties left at their CSS default are omitted,
 * except `flex-direction`, `flex-wrap` and gap, which are always emitted.
 */
export function generateFlexCSS(state: FlexState): string {
  const lines: string[] = [];

  lines.push(".container {");
  lines.push("  display: flex;");
  lines.push(`  flex-direction: ${state.direction};`);
  lines.push(`  flex-wrap: ${state.wrap};`);

  if (state.gap.row === state.gap.column) {
    lines.push(`  gap: ${state.gap.row}px;`);
  } else {
    lines.push(`  row-gap: ${state.gap.row}px;`);
    lines.push(`  column-gap: ${state.gap.column}px;`);
  }

  if (state.justifyContent !== "flex-start") {
    lines.push(`  justify-content: ${state.justifyContent};`);
  }
  if (state.alignItems !== "stretch") {
    lines.push(`  align-items: ${state.alignItems};`);
  }
  // align-content has no effect on a single line
  if (state.alignContent !== "stretch" && state.wrap !== "nowrap") {
    lines.push(`  align-content: ${state.alignContent};`);
  }

  lines.push("}");

  state.items.forEach((item, index) => {
    lines.push("");
    lines.push(`.item-${index + 1} {`);
    lines.push(
      `  flex: ${item.grow} ${item.shrink} ${basisToCSS(item.basis)};`,
    );

    if (item.order !== 0) {
      lines.push(`  order: ${item.order};`);
    }
    if (item.alignSelf) {
      lines.push(`  align-self: ${item.alignSelf};`);
    }

    lines.push("}");
  });

  return lines.join("\n");
}
