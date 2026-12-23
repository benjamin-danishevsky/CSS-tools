import type { CSSProperties } from "react";

/**
 * Colours shared by every sidebar input and select. `inset` uses the page
 * background, for a control that sits inside a tertiary-coloured card.
 */
export function controlStyle(inset = false): CSSProperties {
  return {
    backgroundColor: inset ? "var(--color-bg)" : "var(--color-bg-tertiary)",
    border: "1px solid var(--color-border)",
    color: "var(--color-text)",
  };
}
