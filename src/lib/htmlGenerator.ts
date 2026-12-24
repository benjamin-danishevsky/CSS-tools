import type { GridState } from "../types/grid";
import type { FlexState } from "../types/flex";

export function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/** The only item field the HTML export reads. */
export interface LabelledItem {
  label: string;
}

/**
 * Builds the HTML shared by both editors: a `.container` div holding one
 * `.item-N` div per item, numbered by array position, with the label
 * HTML-escaped. Matches the class names in the generated CSS.
 */
export function itemsToHTML(items: readonly LabelledItem[]): string {
  const lines: string[] = [];
  lines.push('<div class="container">');

  items.forEach((item, index) => {
    lines.push(
      `  <div class="item-${index + 1}">${escapeHtml(item.label)}</div>`,
    );
  });

  lines.push("</div>");
  return lines.join("\n");
}

/** Builds the HTML matching {@link generateCSS} for a grid layout. */
export function generateHTML(state: GridState): string {
  return itemsToHTML(state.items);
}

/** Builds the HTML matching {@link generateFlexCSS} for a flex layout. */
export function generateFlexHTML(state: FlexState): string {
  return itemsToHTML(state.items);
}
