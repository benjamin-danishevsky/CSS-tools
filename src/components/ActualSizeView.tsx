import { containerStyle } from "../lib/canvasStyles";
import { itemDisplayLabel } from "../lib/pageOutput";
import type { Container } from "../types/layout";
import NestedPreview from "./NestedPreview";

/**
 * View-only: an item's inner container drawn at the item's measured on-page
 * size, centred in the canvas area, with a size caption above it.
 */
export default function ActualSizeView({
  container,
  label,
  width,
  height,
}: {
  container: Container;
  label: string;
  width: number;
  height: number;
}) {
  return (
    <section className="canvas-surface flex flex-1 overflow-auto p-6">
      {/* `m-auto` centres it, yet keeps an oversized box scrollable. */}
      <figure className="m-auto flex flex-col items-start gap-2">
        <figcaption
          className="font-mono text-xs font-semibold"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {`${itemDisplayLabel(label)} — ${Math.round(width)} × ${Math.round(height)}px`}
        </figcaption>
        <div
          data-testid="actual-size-box"
          style={{
            ...containerStyle(container),
            width: `${width}px`,
            height: `${height}px`,
            boxSizing: "border-box",
            flexShrink: 0,
            backgroundColor: "var(--color-bg)",
            borderRadius: "var(--radius-md)",
            // Outline, not border: the edge must not take up any of the size.
            outline: "2px dashed var(--color-canvas-grid)",
            outlineOffset: 0,
          }}
        >
          <NestedPreview items={container.items} kind={container.kind} />
        </div>
      </figure>
    </section>
  );
}
