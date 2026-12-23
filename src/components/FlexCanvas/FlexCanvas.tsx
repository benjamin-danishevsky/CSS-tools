import { useEffect, useRef, useState } from "react";
import { useFlexStore } from "../../store/flexStore";
import { findDropIndex, type ItemRect } from "../../lib/flexDragMath";
import type { FlexBasis } from "../../types/flex";

interface ItemDrag {
  id: string;
  target: number | null;
  /** Holder of the pointer capture, so any way of ending can release it. */
  element: Element;
  pointerId: number;
}

function capturePointer(e: React.PointerEvent) {
  try {
    (e.currentTarget as Element).setPointerCapture?.(e.pointerId);
  } catch {
    // Pointer capture unsupported (e.g. jsdom) — safe to ignore.
  }
}

function releasePointer(element: Element, pointerId: number) {
  try {
    element.releasePointerCapture?.(pointerId);
  } catch {
    // ignore
  }
}

function basisToCSS({ value, unit }: FlexBasis): string {
  return unit === "auto" ? "auto" : `${value}${unit}`;
}

function channel(hex: string): number {
  const s = parseInt(hex, 16) / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/**
 * Black or white, whichever contrasts more with a `#rrggbb` background; the
 * better of the two is always at least 4.5:1. Other colour formats get white.
 */
function textColorOn(background: string): string {
  const match = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(background);
  if (!match) return "#fff";
  const [, r, g, b] = match;
  const luminance =
    0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  // Above this luminance black contrasts more than white does.
  return luminance > 0.179 ? "#000" : "#fff";
}

export default function FlexCanvas() {
  const direction = useFlexStore((s) => s.direction);
  const wrap = useFlexStore((s) => s.wrap);
  const justifyContent = useFlexStore((s) => s.justifyContent);
  const alignItems = useFlexStore((s) => s.alignItems);
  const alignContent = useFlexStore((s) => s.alignContent);
  const gap = useFlexStore((s) => s.gap);
  const items = useFlexStore((s) => s.items);
  const selectedItemId = useFlexStore((s) => s.selectedItemId);
  const selectItem = useFlexStore((s) => s.selectItem);
  const moveItem = useFlexStore((s) => s.moveItem);

  const containerRef = useRef<HTMLDivElement>(null);
  const drag = useRef<ItemDrag | null>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // With `order` set, source order no longer decides what is on screen.
  const draggable = items.every((item) => item.order === 0);

  function endDrag() {
    const current = drag.current;
    if (current) releasePointer(current.element, current.pointerId);
    drag.current = null;
    setDraggedId(null);
    setDropTarget(null);
  }

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") endDrag();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  function itemUnderPointer(x: number, y: number) {
    const rects: ItemRect[] = [];
    containerRef.current
      ?.querySelectorAll<HTMLElement>('[data-testid="flex-item"]')
      .forEach((el) => {
        const { left, top, right, bottom } = el.getBoundingClientRect();
        rects.push({
          index: Number(el.dataset.index),
          left,
          top,
          right,
          bottom,
        });
      });
    return findDropIndex(rects, x, y);
  }

  function onPointerDown(e: React.PointerEvent, id: string) {
    if (!draggable || e.button !== 0) return;
    drag.current = {
      id,
      target: null,
      element: e.currentTarget,
      pointerId: e.pointerId,
    };
    setDraggedId(id);
    capturePointer(e);
  }

  function onPointerMove(e: React.PointerEvent) {
    if (!drag.current) return;
    const target = itemUnderPointer(e.clientX, e.clientY);
    drag.current.target = target;
    // The dragged item itself is not highlighted: dropping there does nothing.
    const overSelf = target !== null && items[target]?.id === drag.current.id;
    setDropTarget(overSelf ? null : target);
  }

  function onPointerUp() {
    const current = drag.current;
    if (current && current.target !== null) {
      // Looked up by id: the list may have changed (undo) during the drag.
      const from = items.findIndex((item) => item.id === current.id);
      // moveItem ignores a drop on itself and out-of-range indexes.
      moveItem(from, current.target);
    }
    endDrag();
  }

  return (
    <section
      className="flex flex-1 flex-col overflow-auto p-6"
      style={{
        backgroundColor: "var(--color-canvas-bg)",
        backgroundImage:
          "radial-gradient(circle, var(--color-canvas-grid) 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      }}
    >
      {!draggable && (
        <p
          data-testid="flex-reorder-off"
          className="mb-2 text-xs"
          style={{ color: "var(--color-text-secondary)" }}
        >
          Drag to reorder is off while an item has an order value.
        </p>
      )}
      <div
        ref={containerRef}
        data-testid="flex-container"
        className="flex-1"
        style={{
          display: "flex",
          flexDirection: direction,
          flexWrap: wrap,
          justifyContent,
          alignItems,
          alignContent,
          gap: `${gap.row}px ${gap.column}px`,
          minHeight: 300,
          outline: "2px dashed var(--color-canvas-grid)",
        }}
      >
        {items.length === 0 && (
          <p
            data-testid="flex-empty"
            className="m-auto text-sm"
            style={{ color: "var(--color-text-secondary)" }}
          >
            No items yet — add one from the sidebar.
          </p>
        )}

        {items.map((item, index) => {
          const isSelected = item.id === selectedItemId;
          const isTarget = dropTarget === index;
          const isDragged = draggedId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              data-testid="flex-item"
              data-index={index}
              data-drop-target={isTarget || undefined}
              aria-pressed={isSelected}
              aria-label={item.label ? undefined : "Untitled item"}
              onClick={() => selectItem(item.id)}
              onPointerDown={(e) => onPointerDown(e, item.id)}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={endDrag}
              // Offset keeps the keyboard focus ring clear of the selected ring.
              className="text-[13px] font-semibold transition-[box-shadow,filter] hover:brightness-110 focus-visible:outline-offset-4"
              style={{
                flex: `${item.grow} ${item.shrink} ${basisToCSS(item.basis)}`,
                order: item.order,
                alignSelf: item.alignSelf,
                backgroundColor: item.color,
                color: textColorOn(item.color),
                borderRadius: "var(--radius-md)",
                padding: "12px 16px",
                cursor: isDragged ? "grabbing" : draggable ? "grab" : "default",
                opacity: isDragged ? 0.6 : undefined,
                touchAction: "none",
                boxShadow: isSelected
                  ? "0 0 0 3px var(--color-accent), var(--shadow-md)"
                  : "var(--shadow-sm)",
                // Left unset otherwise, so it cannot hide the focus ring.
                outline: isTarget ? "3px dashed var(--color-text)" : undefined,
              }}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
