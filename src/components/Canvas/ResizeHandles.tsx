import {
  useActivePageStore,
  useEditor,
  useGridContainer,
} from "../../store/editor";
import { activeContainer } from "../../lib/tree";
import { resizeTrackValue } from "../../lib/dragMath";
import { usePointerDrag } from "../../lib/usePointerDrag";
import type { TrackDefinition } from "../../types/grid";

interface ResizeDrag {
  type: "columns" | "rows";
  id: string;
  startPx: number;
  startValue: number;
  containerPx: number;
}

interface ResizeHandlesProps {
  /** The grid container the handles sit in; its size scales fr/% deltas. */
  gridRef: React.RefObject<HTMLDivElement | null>;
}

/**
 * Drag handles on each track boundary of the grid canvas, rendered as grid
 * children: one at the right edge of each column and the bottom edge of each
 * row.
 */
export default function ResizeHandles({ gridRef }: ResizeHandlesProps) {
  const columns = useGridContainer((c) => c.columns);
  const rows = useGridContainer((c) => c.rows);
  const updateTrack = useEditor((s) => s.updateTrack);
  const store = useActivePageStore();

  /** The track being resized, read fresh from the store (not the render). */
  function currentTrack(drag: ResizeDrag) {
    const { root, editingItemId } = store.getState();
    const container = activeContainer(root, editingItemId);
    if (container?.kind !== "grid") return undefined;
    return container[drag.type].find((t) => t.id === drag.id);
  }

  // The track follows the pointer live (canvas and code panel stay in step),
  // but undo tracking is paused for the drag so the whole resize becomes one
  // undo step on drop, and an abandoned resize leaves none.
  function trackValue(drag: ResizeDrag) {
    return currentTrack(drag)?.value;
  }

  const resizeDrag = usePointerDrag<ResizeDrag>({
    onStart: () => store.temporal.getState().pause(),
    onMove: (drag, e) => {
      const current = drag.type === "columns" ? e.clientX : e.clientY;
      const delta = current - drag.startPx;
      const track = currentTrack(drag);
      if (!track) return;
      const newValue = resizeTrackValue(
        { ...track, value: drag.startValue },
        delta,
        drag.containerPx,
      );
      updateTrack(drag.type, drag.id, { value: newValue });
    },
    onDrop: (drag) => {
      const final = trackValue(drag);
      const { resume } = store.temporal.getState();
      if (final === undefined || final === drag.startValue) {
        resume();
        return;
      }
      // Rewind (untracked), then replay the final size as one tracked change.
      // Changes made while paused don't reach the 500ms undo grouping, so
      // break the group on both sides: the resize must not merge into the
      // edit before it, and the next edit must not merge into the resize.
      const { breakUndoGroup } = store.getState();
      updateTrack(drag.type, drag.id, { value: drag.startValue });
      breakUndoGroup();
      resume();
      updateTrack(drag.type, drag.id, { value: final });
      breakUndoGroup();
    },
    // Abandoned: the track goes back to its starting size, untracked.
    onCancel: (drag) => {
      const value = trackValue(drag);
      if (value !== undefined && value !== drag.startValue) {
        updateTrack(drag.type, drag.id, { value: drag.startValue });
      }
      store.temporal.getState().resume();
    },
  });

  function startResize(
    e: React.PointerEvent,
    type: "columns" | "rows",
    track: TrackDefinition,
  ): ResizeDrag {
    e.stopPropagation();
    const rect = gridRef.current?.getBoundingClientRect();
    return {
      type,
      id: track.id,
      startPx: type === "columns" ? e.clientX : e.clientY,
      startValue: track.value,
      containerPx: rect ? (type === "columns" ? rect.width : rect.height) : 0,
    };
  }

  return (
    <>
      {columns.map((col, i) => (
        <div
          key={`col-handle-${col.id}`}
          data-testid={`col-resize-${col.id}`}
          onPointerDown={resizeDrag.onPointerDown((e) =>
            startResize(e, "columns", col),
          )}
          onPointerMove={resizeDrag.onPointerMove}
          onPointerUp={resizeDrag.onPointerUp}
          onPointerCancel={resizeDrag.onPointerCancel}
          onLostPointerCapture={resizeDrag.onLostPointerCapture}
          style={{
            gridColumn: `${i + 1} / ${i + 2}`,
            gridRow: "1 / -1",
            justifySelf: "end",
            // Full height even when the container's alignment is not stretch.
            alignSelf: "stretch",
            width: 8,
            marginRight: -4,
            cursor: "col-resize",
            touchAction: "none",
            zIndex: 2,
          }}
        />
      ))}

      {rows.map((row, i) => (
        <div
          key={`row-handle-${row.id}`}
          data-testid={`row-resize-${row.id}`}
          onPointerDown={resizeDrag.onPointerDown((e) =>
            startResize(e, "rows", row),
          )}
          onPointerMove={resizeDrag.onPointerMove}
          onPointerUp={resizeDrag.onPointerUp}
          onPointerCancel={resizeDrag.onPointerCancel}
          onLostPointerCapture={resizeDrag.onLostPointerCapture}
          style={{
            gridRow: `${i + 1} / ${i + 2}`,
            gridColumn: "1 / -1",
            alignSelf: "end",
            justifySelf: "stretch",
            height: 8,
            marginBottom: -4,
            cursor: "row-resize",
            touchAction: "none",
            zIndex: 2,
          }}
        />
      ))}
    </>
  );
}
