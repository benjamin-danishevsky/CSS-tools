import { useId } from "react";
import { useGridStore } from "../../store/gridStore";
import InfoTip from "../InfoTip";
import { Field } from "../ui/Field";
import { NumberField } from "../ui/NumberField";

export default function GapControls() {
  const gap = useGridStore((s) => s.gap);
  const setGap = useGridStore((s) => s.setGap);
  const rowId = useId();
  const columnId = useId();

  const fields = [
    {
      id: rowId,
      label: "Row",
      testId: "row-gap-input",
      value: gap.row,
      commit: (row: number) => setGap({ row }),
    },
    {
      id: columnId,
      label: "Column",
      testId: "column-gap-input",
      value: gap.column,
      commit: (column: number) => setGap({ column }),
    },
  ];

  return (
    <div>
      <div className="mb-2 flex items-center gap-1.5">
        <h3
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--color-text-muted)" }}
        >
          Gap
        </h3>
        <InfoTip termKey="gap" />
      </div>
      <div className="flex gap-3">
        {fields.map((field) => (
          <Field key={field.testId} id={field.id} label={field.label}>
            <span className="flex items-center gap-1">
              <NumberField
                id={field.id}
                testId={field.testId}
                value={field.value}
                onCommit={field.commit}
                min={0}
                className="w-16"
              />
              <span
                aria-hidden="true"
                className="text-[10px]"
                style={{ color: "var(--color-text-muted)" }}
              >
                px
              </span>
            </span>
          </Field>
        ))}
      </div>
    </div>
  );
}
