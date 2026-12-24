import type { FlexItem } from "../types/flex";
import type { FlexContainer } from "../types/layout";
import { gapDeclarations } from "./cssGenerator";
import { sizeToCSS } from "./formatSize";

/** The `.container` declarations of a flexbox, one `  prop: value;` per line. */
export function flexContainerDeclarations(
  c: Omit<FlexContainer, "kind" | "items">,
): string[] {
  const lines: string[] = ["  display: flex;"];
  lines.push(`  flex-direction: ${c.direction};`);
  lines.push(`  flex-wrap: ${c.wrap};`);

  lines.push(...gapDeclarations(c.gap));

  if (c.justifyContent !== "flex-start") {
    lines.push(`  justify-content: ${c.justifyContent};`);
  }
  if (c.alignItems !== "stretch") {
    lines.push(`  align-items: ${c.alignItems};`);
  }
  // align-content has no effect on a single line
  if (c.alignContent !== "stretch" && c.wrap !== "nowrap") {
    lines.push(`  align-content: ${c.alignContent};`);
  }

  return lines;
}

/** The declarations that size and order one flex item. */
export function flexItemDeclarations(item: FlexItem): string[] {
  const lines: string[] = [
    `  flex: ${item.grow} ${item.shrink} ${sizeToCSS(item.basis)};`,
  ];

  if (item.order !== 0) {
    lines.push(`  order: ${item.order};`);
  }
  if (item.alignSelf) {
    lines.push(`  align-self: ${item.alignSelf};`);
  }

  return lines;
}
