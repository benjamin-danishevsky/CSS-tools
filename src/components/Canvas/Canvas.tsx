import { useRef, useState } from "react";
import { useGridStore } from "../../store/gridStore";
import { trackToString } from "../../lib/gridParser";
import { findCellAtPoint, clampStart, type CellRect } from "../../lib/dragMath";
import { textColorOn } from "../../lib/textColor";
import { usePointerDrag } from "../../lib/usePointerDrag";
import TrackLabels from "./TrackLabels";
import ResizeHandles from "./ResizeHandles";

interface Preview {
  colStart: number;
  colEnd: number;
  rowStart: number;
  rowEnd: number;
}

interface ItemDrag {
  id: string;
  colSpan: number;
  rowSpan: number;
  target: Preview | null;
}

export default function Canvas() {
  const columns = useGridStore((s) => s.columns);
  const rows = useGridStore((s) => s.rows);
  const gap = useGridStore((s) => s.gap);
  const items = useGridStore((s) => s.items);
  const selectedItemId = useGridStore((s) => s.selectedItemId);
  const selectItem = useGridStore((s) => s.selectItem);
  const updateItem = useGridStore((s) => s.updateItem);

  const gridRef = useRef<HTMLDivElement>(null);
  const [preview, setPreview] = useState<Preview | null>(null);

  const gridTemplateColumns = columns.map(trackToString).join(" ");
  const gridTemplateRows = rows.map(trackToString).join(" ");
  const gapValue =
    gap.row === gap.column ? `${gap.row}px` : `${gap.row}px ${gap.column}px`;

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
        updateItem(drag.id, {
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
      className="flex flex-1 items-center justify-center overflow-auto p-6"
      style={{
        backgroundColor: "var(--color-canvas-bg)",
        backgroundImage:
          "radial-gradient(circle, var(--color-canvas-grid) 1px, transparent 1px)",
        backgroundSize: "20px 20px",
      }}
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

        <TrackLabels axis="columns" />
        <TrackLabels axis="rows" />

        <div
          ref={gridRef}
          data-testid="grid-container"
          className="h-full w-full"
          style={{
            display: "grid",
            gridTemplateColumns,
            gridTemplateRows,
            gap: gapValue,
            minHeight: 300,
            position: "relative",
          }}
        >
          {cells}

          {items.map((item) => {
            const isSelected = item.id === selectedItemId;
            return (
              <div
                key={item.id}
                data-testid={`grid-item-${item.id}`}
                onClick={() => selectItem(item.id)}
                onPointerDown={itemDrag.onPointerDown((e) =>
                  startItemDrag(e, item),
                )}
                onPointerMove={itemDrag.onPointerMove}
                onPointerUp={itemDrag.onPointerUp}
                onPointerCancel={itemDrag.onPointerCancel}
                className="flex flex-col items-center justify-center transition-shadow"
                style={{
                  gridColumn: `${item.gridColumnStart} / ${item.gridColumnEnd}`,
                  gridRow: `${item.gridRowStart} / ${item.gridRowEnd}`,
                  backgroundColor: item.color,
                  borderRadius: "var(--radius-md)",
                  padding: "8px 12px",
                  color: textColorOn(item.color),
                  fontWeight: 600,
                  fontSize: 13,
                  zIndex: 1,
                  cursor: "grab",
                  touchAction: "none",
                  boxShadow: isSelected
                    ? "0 0 0 3px var(--color-accent), var(--shadow-md)"
                    : "var(--shadow-sm)",
                  outline: isSelected
                    ? "2px solid var(--color-accent-light)"
                    : "none",
                }}
              >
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
              </div>
            );
          })}

          <ResizeHandles gridRef={gridRef} />

          {preview && (
            <div
              data-testid="drag-preview"
              style={{
                gridColumn: `${preview.colStart} / ${preview.colEnd}`,
                gridRow: `${preview.rowStart} / ${preview.rowEnd}`,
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
