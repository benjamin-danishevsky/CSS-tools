import { useGridContainer } from "../../store/editor";
import { trackToString } from "../../lib/gridParser";

interface TrackLabelsProps {
  axis: "columns" | "rows";
}

/**
 * Size labels for one axis of the grid canvas, laid out on the same tracks
 * and gap as the grid so each label lines up with its column (above) or row
 * (beside).
 */
export default function TrackLabels({ axis }: TrackLabelsProps) {
  const tracks = useGridContainer((c) => c[axis]);
  const gap = useGridContainer((c) => c.gap);
  const template = tracks.map(trackToString).join(" ");

  if (axis === "columns") {
    return (
      <div
        style={{
          display: "grid",
          gridTemplateColumns: template,
          columnGap: gap.column,
        }}
      >
        {tracks.map((col) => (
          <div
            key={`col-label-${col.id}`}
            data-testid={`col-label-${col.id}`}
            className="truncate text-center font-mono text-[11px] font-semibold"
            style={{ color: "var(--color-text-muted)" }}
            title={`Column: ${trackToString(col)}`}
          >
            {trackToString(col)}
          </div>
        ))}
      </div>
    );
  }

  return (
    <div
      style={{
        display: "grid",
        gridTemplateRows: template,
        rowGap: gap.row,
      }}
    >
      {tracks.map((row) => (
        <div
          key={`row-label-${row.id}`}
          data-testid={`row-label-${row.id}`}
          className="flex items-center justify-center pr-1 font-mono text-[11px] font-semibold"
          style={{ color: "var(--color-text-muted)" }}
          title={`Row: ${trackToString(row)}`}
        >
          {trackToString(row)}
        </div>
      ))}
    </div>
  );
}
