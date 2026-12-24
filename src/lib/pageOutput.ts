/**
 * The code panel's output for a whole page: a root container plus the
 * containers nested in its items. A page without nesting produces exactly
 * what the single-editor generators produce.
 */
import type { Container, ItemNode } from "../types/layout";
import { gridContainerDeclarations, gridItemDeclarations } from "./cssGenerator";
import { explainFlexLayout } from "./explainFlexLayout";
import { explainLayout } from "./explainLayout";
import {
  flexContainerDeclarations,
  flexItemDeclarations,
} from "./flexCssGenerator";
import { escapeHtml } from "./htmlGenerator";
import { innerContainers } from "./tree";

/** An item's label, or a stand-in so the UI never shows a blank name. */
export function itemDisplayLabel(label: string): string {
  return label || "Untitled item";
}

function containerDeclarations(c: Container): string[] {
  return c.kind === "grid"
    ? gridContainerDeclarations(c)
    : flexContainerDeclarations(c);
}

/** Each item of `c` with its declarations for that kind of container. */
function itemRules(c: Container): { item: ItemNode; declarations: string[] }[] {
  return c.kind === "grid"
    ? c.items.map((item) => ({
        item,
        declarations: gridItemDeclarations(item),
      }))
    : c.items.map((item) => ({
        item,
        declarations: flexItemDeclarations(item),
      }));
}

function rule(selector: string, declarations: string[]): string {
  return [`${selector} {`, ...declarations, "}"].join("\n");
}

/**
 * CSS for the whole page. A root item that is also a container gets its
 * placement and container properties in one `.item-N` rule, followed by a
 * `.item-N-M` rule for each inner item.
 */
export function generatePageCSS(root: Container): string {
  const rules = [rule(".container", containerDeclarations(root))];

  itemRules(root).forEach(({ item, declarations }, index) => {
    const name = `.item-${index + 1}`;
    const { inner } = item;
    rules.push(
      rule(name, [
        ...declarations,
        ...(inner ? containerDeclarations(inner) : []),
      ]),
    );
    if (inner) {
      itemRules(inner).forEach((child, childIndex) => {
        rules.push(rule(`${name}-${childIndex + 1}`, child.declarations));
      });
    }
  });

  return rules.join("\n\n");
}

function itemsToLines(
  items: ItemNode[],
  classPrefix: string,
  indent: string,
): string[] {
  return items.flatMap((item, index) => {
    const name = `${classPrefix}-${index + 1}`;
    const open = `${indent}<div class="${name}">`;
    if (!item.inner) return [`${open}${escapeHtml(item.label)}</div>`];
    const children = itemsToLines(item.inner.items, name, `${indent}  `);
    // An empty container closes on its own line, with no whitespace inside.
    if (children.length === 0) return [`${open}</div>`];
    return [open, ...children, `${indent}</div>`];
  });
}

/**
 * HTML matching {@link generatePageCSS}. An item with an inner container
 * holds that container's items instead of its own label.
 */
export function generatePageHTML(root: Container): string {
  return [
    '<div class="container">',
    ...itemsToLines(root.items, "item", "  "),
    "</div>",
  ].join("\n");
}

function explainContainer(c: Container): string[] {
  // The explainers take editor state; a selection does not affect the text.
  return c.kind === "grid"
    ? explainLayout({ ...c, selectedItemId: null })
    : explainFlexLayout({ ...c, selectedItemId: null });
}

/** Plain-English sentences for the root, then for each inner container. */
export function explainPage(root: Container): string[] {
  return [
    ...explainContainer(root),
    ...innerContainers(root).flatMap(({ item, inner }) => [
      `Inside ${itemDisplayLabel(item.label)}:`,
      ...explainContainer(inner),
    ]),
  ];
}
