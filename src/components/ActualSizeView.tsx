import { containerStyle } from "../lib/canvasStyles";
import { itemDisplayLabel } from "../lib/pageOutput";
import type { Container } from "../types/layout";
import NestedPreview from "./NestedPreview";

/**
 * View-only: an item's inner container drawn at the item's measured on-page
 * size, centred in the canvas area, with a size caption and a "view only"
 * note above it. A box larger than the area scrolls.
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
    <section
      // Focusable so an oversized box can be scrolled from the keyboard.
      tabIndex={0}
      aria-label="Actual size preview"
      className="canvas-surface flex min-w-0 flex-1 overflow-auto p-3"
    >
      {/* Auto margins centre the figure when it fits and drop to 0 when it
          does not, so a box larger than the area starts at the top left and
          scrolls; nothing is cut off. The box is never scaled. */}
      <figure className="m-auto flex flex-col items-start gap-2">
        <figcaption className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-xs">
          <span
            className="font-mono font-semibold"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {`${itemDisplayLabel(label)} — ${Math.round(width)} × ${Math.round(height)}px`}
          </span>
          <span
            className="font-medium"
            style={{ color: "var(--color-text-secondary)" }}
          >
            View only — turn off Actual size to edit
          </span>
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
            userSelect: "none",
          }}
        >
          <NestedPreview items={container.items} kind={container.kind} />
        </div>
      </figure>
    </section>
  );
}
