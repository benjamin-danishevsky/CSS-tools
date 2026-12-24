import { useRef, useState, type CSSProperties } from "react";
import { useActiveContainer, useEditor, useRoot } from "../../store/editor";
import { findDropIndex, type ItemRect } from "../../lib/flexDragMath";
import {
  flexContainerStyle,
  flexItemPlacement,
  itemChrome,
} from "../../lib/canvasStyles";
import { useDropClickGuard, usePointerDrag } from "../../lib/usePointerDrag";
import ContainerContent from "../ContainerContent";

interface ItemDrag {
  id: string;
  target: number | null;
}

/**
 * The flex canvas for the active container. With `staticRoot` it instead
 * draws the page's root, inert and hidden from assistive tech, so the
 * Actual size view can measure an item at its page-level size.
 */
export default function FlexCanvas({
  staticRoot = false,
}: {
  staticRoot?: boolean;
}) {
  // The container to draw: the active one, or the page root when static.
  const active = useActiveContainer();
  const root = useRoot();
  const container = staticRoot ? root : active;
  if (container?.kind !== "flex") {
    throw new Error("FlexCanvas: the shown container is not flex");
  }
  const { items } = container;
  // Selection, reordering and drill-in from the store.
  const selectedItemId = useEditor((s) => s.selectedItemId);
  const selectItem = useEditor((s) => s.selectItem);
  const moveItem = useEditor((s) => s.moveItem);
  const enterItem = useEditor((s) => s.enterItem);
  // Only page-level (root) items can be entered.
  const atPageLevel = useEditor((s) => s.editingItemId === null);
  const dropGuard = useDropClickGuard();

  // The flex element (for hit-testing), the highlighted drop slot and the dragged item.
  const containerRef = useRef<HTMLDivElement>(null);
  const [dropTarget, setDropTarget] = useState<number | null>(null);
  const [draggedId, setDraggedId] = useState<string | null>(null);

  // With `order` set, source order no longer decides what is on screen.
  const draggable = items.every((item) => item.order === 0);

  function clearDrag() {
    setDraggedId(null);
    setDropTarget(null);
  }

  // Drag to reorder: highlight the item under the pointer, move on drop.
  const drag = usePointerDrag<ItemDrag>({
    onStart: (data) => setDraggedId(data.id),
    onMove: (data, e) => {
      const target = itemUnderPointer(e.clientX, e.clientY);
      data.target = target;
      // The dragged item itself is not highlighted: dropping there does nothing.
      const overSelf = target !== null && items[target]?.id === data.id;
      setDropTarget(overSelf ? null : target);
    },
    onDrop: (data) => {
      if (data.target !== null) {
        // Looked up by id: the list may have changed (undo) during the drag.
        const from = items.findIndex((item) => item.id === data.id);
        // moveItem ignores a drop on itself and out-of-range indexes.
        if (from !== -1 && from !== data.target && data.target < items.length) {
          dropGuard.markMoved();
        }
        moveItem(from, data.target);
      }
      clearDrag();
    },
    onCancel: clearDrag,
  });

  // Double-click enters a root item, unless a drag just moved it.
  function onItemDoubleClick(id: string) {
    if (dropGuard.recentlyMoved()) return;
    enterItem(id);
  }

  /**
   * Root items only. Enter enters the item; `preventDefault` stops a
   * <button> from also clicking. A `div role="button"` selects on Space, as a
   * button would.
   */
  function onRootItemKeyDown(e: React.KeyboardEvent, id: string) {
    if (e.target !== e.currentTarget) return;
    if (e.key === "Enter") {
      e.preventDefault();
      enterItem(id);
    } else if (e.key === " " && e.currentTarget.tagName !== "BUTTON") {
      e.preventDefault();
      selectItem(id);
    }
  }

  // The index of the item under a screen point, from each item's on-screen box.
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

  // Render: the reorder-off note, then the flex container and its items.
  return (
    <section
      aria-hidden={staticRoot || undefined}
      className="canvas-surface flex flex-1 flex-col overflow-auto p-6"
    >
      {!draggable && (
        <p
          data-testid="flex-reorder-off"
          className="mb-2 text-xs text-fg-secondary"
        >
          Drag to reorder is off while an item has an order value.
        </p>
      )}
      <div
        ref={containerRef}
        data-testid={staticRoot ? undefined : "flex-container"}
        className="flex-1"
        style={{
          ...flexContainerStyle(container),
          minHeight: 300,
          outline: "2px dashed var(--color-canvas-grid)",
        }}
      >
        {items.length === 0 && (
          <p
            data-testid="flex-empty"
            className="m-auto text-sm text-fg-secondary"
          >
            No items yet — add one from the sidebar.
          </p>
        )}

        {/* Each item: a div when it holds an inner layout, else a button. */}
        {items.map((item, index) => {
          const isSelected = !staticRoot && item.id === selectedItemId;
          const isTarget = !staticRoot && dropTarget === index;
          const isDragged = !staticRoot && draggedId === item.id;
          const { inner } = item;
          // The static render is the same box with no handlers, focus or
          // selection, so `interactive` is null there.
          const interactive = staticRoot
            ? null
            : {
                "data-testid": "flex-item",
                "data-index": index,
                "data-drop-target": isTarget || undefined,
                "aria-pressed": isSelected,
                onClick: () => selectItem(item.id),
                onPointerDown: drag.onPointerDown(() =>
                  draggable ? { id: item.id, target: null } : null,
                ),
                ...drag.moveHandlers,
                // Inner items (drilled in) cannot be entered.
                ...(atPageLevel && {
                  title: "Double-click to edit inside",
                  onDoubleClick: () => onItemDoubleClick(item.id),
                  onKeyDown: (e: React.KeyboardEvent) =>
                    onRootItemKeyDown(e, item.id),
                }),
              };
          const style: CSSProperties = {
            ...flexItemPlacement(item),
            ...itemChrome(item, isSelected, "flex"),
            ...(interactive && {
              cursor: isDragged ? "grabbing" : draggable ? "grab" : "default",
              opacity: isDragged ? 0.6 : undefined,
              touchAction: "none",
              // Left unset otherwise, so it cannot hide the focus ring.
              outline: isTarget ? "3px dashed var(--color-text)" : undefined,
            }),
          };

          // A button cannot reliably be a grid or flex container of blocks.
          if (inner) {
            return (
              <div
                key={item.id}
                data-item-id={item.id}
                {...interactive}
                role={interactive ? "button" : undefined}
                tabIndex={interactive ? 0 : -1}
                // `!` beats the `[tabindex]` focus offset in index.css.
                className={
                  interactive
                    ? "transition-[box-shadow,filter] hover:brightness-110 focus-visible:!outline-offset-4"
                    : undefined
                }
                style={style}
              >
                <ContainerContent item={item} inner={inner} />
              </div>
            );
          }
          return (
            <button
              key={item.id}
              type="button"
              data-item-id={item.id}
              {...interactive}
              tabIndex={interactive ? undefined : -1}
              aria-label={interactive && !item.label ? "Untitled item" : undefined}
              // Offset keeps the keyboard focus ring clear of the selected ring.
              className={`text-[13px] font-semibold ${
                interactive
                  ? "transition-[box-shadow,filter] hover:brightness-110 focus-visible:outline-offset-4"
                  : ""
              }`}
              style={style}
            >
              {item.label}
            </button>
          );
        })}
      </div>
    </section>
  );
}
