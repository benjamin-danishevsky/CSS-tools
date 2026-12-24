import { useRef, useState } from "react";
import { useActiveContainer, useEditor, useRoot } from "../../store/editor";
import {
  containerItemChrome,
  containerStyle,
  emptyContainerMinSize,
  gridContainerStyle,
  gridItemPlacement,
  plainItemChrome,
} from "../../lib/canvasStyles";
import { findCellAtPoint, clampStart, type CellRect } from "../../lib/dragMath";
import { usePointerDrag } from "../../lib/usePointerDrag";
import ContainerContent from "../ContainerContent";
import TrackLabels from "./TrackLabels";
import ResizeHandles from "./ResizeHandles";

interface Preview {
  colStart: number;
  colEnd: number;
  rowStart: number;
  rowEnd: number;
}

const FOCUS_RING =
  "focus-visible:!outline focus-visible:!outline-2 focus-visible:!outline-offset-4 focus-visible:!outline-[color:var(--color-accent)]";

const ENTER_HINT = "Double-click to edit inside";

/** A double-click this soon after a drop that moved the item is ignored. */
const DROP_DOUBLE_CLICK_GUARD_MS = 400;

interface ItemDrag {
  id: string;
  colSpan: number;
  rowSpan: number;
  target: Preview | null;
}

/**
 * The grid canvas for the active container. With `staticRoot` it instead
 * draws the page's root, inert and hidden from assistive tech, so the
 * Actual size view can measure an item at its page-level size.
 */
export default function Canvas({
  staticRoot = false,
}: {
  staticRoot?: boolean;
}) {
  const active = useActiveContainer();
  const root = useRoot();
  const container = staticRoot ? root : active;
  if (container?.kind !== "grid") {
    throw new Error("Canvas: the shown container is not a grid");
  }
  const { columns, rows, items } = container;
  const selectedItemId = useEditor((s) => s.selectedItemId);
  const selectItem = useEditor((s) => s.selectItem);
  const updateGridItem = useEditor((s) => s.updateGridItem);
  const enterItem = useEditor((s) => s.enterItem);
  // Only page-level (root) items can be entered.
  const atPageLevel = useEditor((s) => s.editingItemId === null);
  const lastMoveDrop = useRef(0);

  const gridRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);

  function cellUnderPointer(x: number, y: number) {
    const grid = gridRef.current;
    if (!grid) return null;
    const rects: CellRect[] = [];
    grid.querySelectorAll('[data-testid="grid-cell"]').forEach((el) => {
      const cell = el as HTMLElement;
      const r = cell.getBoundingClientRect();
      rects.push({
        row: Number(cell.dataset.row),
        col: Number(cell.dataset.col),
        left: r.left,
        top: r.top,
        right: r.right,
        bottom: r.bottom,
      });
    });
    return findCellAtPoint(rects, x, y);
  }

  // ----- Item drag-to-place -----
  // Selection happens once, in onClick, which follows pointerup.
  const itemDrag = usePointerDrag<ItemDrag>({
    onMove: (drag, e) => {
      const cell = cellUnderPointer(e.clientX, e.clientY);
      if (!cell) return;
      const colStart = clampStart(cell.col, drag.colSpan, columns.length);
      const rowStart = clampStart(cell.row, drag.rowSpan, rows.length);
      const target: Preview = {
        colStart,
        colEnd: colStart + drag.colSpan,
        rowStart,
        rowEnd: rowStart + drag.rowSpan,
      };
      drag.target = target;
      setPreview(target);
    },
    onDrop: (drag) => {
      if (drag.target) {
        const item = items.find((i) => i.id === drag.id);
        if (
          item &&
          (item.gridColumnStart !== drag.target.colStart ||
            item.gridRowStart !== drag.target.rowStart)
        ) {
          lastMoveDrop.current = Date.now();
        }
        updateGridItem(drag.id, {
          gridColumnStart: drag.target.colStart,
          gridColumnEnd: drag.target.colEnd,
          gridRowStart: drag.target.rowStart,
          gridRowEnd: drag.target.rowEnd,
        });
      }
      setPreview(null);
    },
    // Abandoned: the item stays where it was.
    onCancel: () => setPreview(null),
  });

  function startItemDrag(
    e: React.PointerEvent,
    item: (typeof items)[number],
  ): ItemDrag {
    e.stopPropagation();
    return {
      id: item.id,
      colSpan: item.gridColumnEnd - item.gridColumnStart,
      rowSpan: item.gridRowEnd - item.gridRowStart,
      target: null,
    };
  }

  function onItemDoubleClick(id: string) {
    if (!atPageLevel) return;
    if (Date.now() - lastMoveDrop.current < DROP_DOUBLE_CLICK_GUARD_MS) return;
    enterItem(id);
  }

  /** Items act as buttons: Space selects; Enter enters a root item. */
  function onItemKeyDown(e: React.KeyboardEvent, id: string) {
    if (e.target !== e.currentTarget) return;
    if (e.key === " ") {
      e.preventDefault();
      selectItem(id);
    } else if (e.key === "Enter") {
      e.preventDefault();
      if (atPageLevel) enterItem(id);
      else selectItem(id);
    }
  }

  const cells = [];
  for (let r = 0; r < rows.length; r++) {
    for (let c = 0; c < columns.length; c++) {
      cells.push(
        <div
          key={`cell-${r}-${c}`}
          data-testid="grid-cell"
          data-row={r + 1}
          data-col={c + 1}
          className="rounded"
          style={{
            gridColumn: `${c + 1} / ${c + 2}`,
            gridRow: `${r + 1} / ${r + 2}`,
            // Cells outline the tracks, whatever the container's alignment.
            justifySelf: "stretch",
            alignSelf: "stretch",
            border: "1px dashed var(--color-canvas-grid)",
            minHeight: 40,
            minWidth: 40,
          }}
        />,
      );
    }
  }

  return (
    <section
      aria-hidden={staticRoot || undefined}
      className="canvas-surface flex flex-1 items-center justify-center overflow-auto p-6"
    >
      <div
        className="h-full w-full"
        style={{
          display: "grid",
          gridTemplateColumns: "auto 1fr",
          gridTemplateRows: "auto 1fr",
          gap: 6,
        }}
      >
        {/* corner spacer */}
        <div />

        <TrackLabels axis="columns" container={container} />
        <TrackLabels axis="rows" container={container} />

        <div
          ref={gridRef}
          data-testid={staticRoot ? undefined : "grid-container"}
          className="h-full w-full"
          style={{
            ...gridContainerStyle(container),
            minHeight: 300,
            position: "relative",
          }}
        >
          {cells}

          {items.map((item) => {
            const isSelected = !staticRoot && item.id === selectedItemId;
            const { inner } = item;
            const interaction = staticRoot
              ? {}
              : {
                  "data-testid": `grid-item-${item.id}`,
                  role: "button",
                  tabIndex: 0,
                  "aria-pressed": isSelected,
                  title: atPageLevel ? ENTER_HINT : undefined,
                  onClick: () => selectItem(item.id),
                  onDoubleClick: () => onItemDoubleClick(item.id),
                  onKeyDown: (e: React.KeyboardEvent) =>
                    onItemKeyDown(e, item.id),
                  onPointerDown: itemDrag.onPointerDown((e) =>
                    startItemDrag(e, item),
                  ),
                  onPointerMove: itemDrag.onPointerMove,
                  onPointerUp: itemDrag.onPointerUp,
                  onPointerCancel: itemDrag.onPointerCancel,
                  onLostPointerCapture: itemDrag.onLostPointerCapture,
                };
            return (
              <div
                key={item.id}
                data-item-id={item.id}
                {...interaction}
                // A container item gets no layout classes: they would align
                // its inner items differently from the exported CSS.
                // `!` beats the inline `outline` that marks the selection, so
                // the keyboard focus ring always shows.
                className={`${
                  inner
                    ? "transition-[box-shadow,filter]"
                    : "flex flex-col items-center justify-center transition-[box-shadow,filter]"
                } hover:brightness-110 ${FOCUS_RING}`}
                style={{
                  ...gridItemPlacement(item),
                  ...(inner
                    ? {
                        ...containerStyle(inner),
                        ...containerItemChrome(isSelected),
                        ...emptyContainerMinSize(inner),
                        // Dragging must not highlight the preview text.
                        userSelect: "none",
                      }
                    : plainItemChrome(item.color, isSelected, "grid")),
                  zIndex: 1,
                  cursor: "grab",
                  touchAction: "none",
                }}
              >
                {inner ? (
                  <ContainerContent item={item} inner={inner} />
                ) : (
                  <>
                    <span>{item.label}</span>
                    <span
                      style={{
                        fontSize: 11,
                        opacity: 0.8,
                        fontWeight: 400,
                        marginTop: 2,
                      }}
                    >
                      col {item.gridColumnStart}/{item.gridColumnEnd}, row{" "}
                      {item.gridRowStart}/{item.gridRowEnd}
                    </span>
                  </>
                )}
              </div>
            );
          })}

          {!staticRoot && <ResizeHandles gridRef={gridRef} />}

          {!staticRoot && preview && (
            <div
              data-testid="drag-preview"
              style={{
                gridColumn: `${preview.colStart} / ${preview.colEnd}`,
                gridRow: `${preview.rowStart} / ${preview.rowEnd}`,
                justifySelf: "stretch",
                alignSelf: "stretch",
                border: "2px dashed var(--color-accent)",
                borderRadius: "var(--radius-md)",
                backgroundColor: "var(--color-accent-bg)",
                opacity: 0.7,
                zIndex: 3,
                pointerEvents: "none",
              }}
            />
          )}
        </div>
      </div>
    </section>
  );
}
