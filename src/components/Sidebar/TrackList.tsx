import { useRef } from "react";
import { useGridStore } from "../../store/gridStore";
import { TRACK_UNITS } from "../../types/grid";
import type { TrackDefinition } from "../../types/grid";
import InfoTip from "../InfoTip";
import { NumberField } from "../ui/NumberField";
import { Select } from "../ui/Select";

interface TrackListProps {
  type: "columns" | "rows";
}

export default function TrackList({ type }: TrackListProps) {
  const tracks = useGridStore((s) => s[type]);
  const updateTrack = useGridStore((s) => s.updateTrack);
  const addTrack = useGridStore((s) =>
    type === "columns" ? s.addColumn : s.addRow,
  );
  const removeTrack = useGridStore((s) =>
    type === "columns" ? s.removeColumn : s.removeRow,
  );

  const label = type === "columns" ? "Columns" : "Rows";
  const singular = type === "columns" ? "Column" : "Row";
  const addRef = useRef<HTMLButtonElement>(null);
  const removeRefs = useRef(new Map<string, HTMLButtonElement>());

  /** Remove a track and keep keyboard focus in the list instead of on <body>. */
  function removeAndKeepFocus(id: string) {
    const index = tracks.findIndex((t) => t.id === id);
    const neighbour = tracks[index + 1] ?? tracks[index - 1];
    removeTrack(id);
    const target = neighbour ? removeRefs.current.get(neighbour.id) : null;
    (target ?? addRef.current)?.focus();
  }

  return (
    <div data-testid={`${type}-section`}>
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-1.5">
          <h3
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--color-text-muted)" }}
          >
            {label}
          </h3>
          {type === "columns" && <InfoTip termKey="units" />}
        </div>
        <button
          type="button"
          ref={addRef}
          data-testid={`add-${type === "columns" ? "column" : "row"}-btn`}
          onClick={() => addTrack()}
          className="flex items-center justify-center rounded-md px-2 py-1 text-xs font-medium transition-colors"
          style={{
            backgroundColor: "var(--color-accent-bg)",
            color: "var(--color-accent)",
          }}
        >
          + Add
        </button>
      </div>

      <div className="flex flex-col gap-1.5">
        {tracks.map((track: TrackDefinition, index) => (
          <div key={track.id} className="flex items-center gap-1.5">
            <NumberField
              testId={`track-value-${track.id}`}
              ariaLabel={`${singular} ${index + 1} size`}
              value={track.value}
              disabled={track.unit === "auto"}
              onCommit={(value) => updateTrack(type, track.id, { value })}
              min={0}
              step={track.unit === "fr" ? 0.5 : 1}
              className="w-14"
            />
            <Select
              testId={`track-unit-${track.id}`}
              ariaLabel={`${singular} ${index + 1} unit`}
              value={track.unit}
              options={TRACK_UNITS}
              onChange={(unit) =>
                updateTrack(type, track.id, {
                  unit,
                  value: unit === "auto" ? 0 : track.value || 1,
                })
              }
              className=""
            />
            <button
              type="button"
              ref={(el) => {
                if (el) removeRefs.current.set(track.id, el);
                else removeRefs.current.delete(track.id);
              }}
              data-testid={`remove-track-${track.id}`}
              onClick={() => removeAndKeepFocus(track.id)}
              className="ml-auto rounded-md px-1.5 py-0.5 text-xs transition-colors"
              style={{ color: "var(--color-danger)" }}
              aria-label={`Remove ${singular.toLowerCase()} ${index + 1}`}
            >
              ×
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
