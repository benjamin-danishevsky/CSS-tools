import { sizeToCSS } from "../../lib/formatSize";
import type { GridContainer } from "../../types/layout";

interface TrackLabelsProps {
  axis: "columns" | "rows";
  /** The grid the canvas shows: the active container, or the page root. */
  container: GridContainer;
}

/**
 * Size labels for one axis of the grid canvas, laid out on the same tracks
 * and gap as the grid so each label lines up with its column (above) or row
 * (beside).
 */
export default function TrackLabels({ axis, container }: TrackLabelsProps) {
  const tracks = container[axis];
  const { gap } = container;
  const template = tracks.map(sizeToCSS).join(" ");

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
            className="truncate text-center font-mono text-[11px] font-semibold text-fg-muted"
            title={`Column: ${sizeToCSS(col)}`}
          >
            {sizeToCSS(col)}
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
          className="flex items-center justify-center pr-1 font-mono text-[11px] font-semibold text-fg-muted"
          title={`Row: ${sizeToCSS(row)}`}
        >
          {sizeToCSS(row)}
        </div>
      ))}
    </div>
  );
}
