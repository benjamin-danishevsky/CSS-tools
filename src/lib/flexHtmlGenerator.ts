import type { FlexState } from "../types/flex";

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Builds the HTML matching {@link generateFlexCSS}: one `.item-N` div per
 * item, by array position, with the label HTML-escaped.
 */
export function generateFlexHTML(state: FlexState): string {
  const lines: string[] = [];
  lines.push('<div class="container">');

  state.items.forEach((item, index) => {
    lines.push(
      `  <div class="item-${index + 1}">${escapeHtml(item.label)}</div>`,
    );
  });

  lines.push("</div>");
  return lines.join("\n");
}
