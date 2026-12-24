import { useId } from "react";
import { useEditor, useGridContainer } from "../../store/editor";
import { Field } from "../ui/Field";
import { NumberField } from "../ui/NumberField";
import { SectionHeader } from "../ui/SectionHeader";

export default function GapControls() {
  const gap = useGridContainer((c) => c.gap);
  const setGap = useEditor((s) => s.setGap);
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
      <SectionHeader title="Gap" termKey="gap" />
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
