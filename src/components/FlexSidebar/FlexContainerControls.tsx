import { useId } from "react";
import { useFlexStore } from "../../store/flexStore";
import type { FlexContainerProperty, FlexState } from "../../types/flex";
import type { TermKey } from "../../lib/glossary";
import InfoTip from "../InfoTip";
import { Field } from "../ui/Field";
import { NumberField } from "../ui/NumberField";

type ContainerOptions = {
  [K in FlexContainerProperty]: readonly FlexState[K][];
};

const OPTIONS: ContainerOptions = {
  direction: ["row", "row-reverse", "column", "column-reverse"],
  wrap: ["nowrap", "wrap", "wrap-reverse"],
  justifyContent: [
    "flex-start",
    "flex-end",
    "center",
    "space-between",
    "space-around",
    "space-evenly",
  ],
  alignItems: ["flex-start", "flex-end", "center", "stretch", "baseline"],
  alignContent: [
    "flex-start",
    "flex-end",
    "center",
    "stretch",
    "space-between",
    "space-around",
    "space-evenly",
  ],
};

interface ContainerSelectProps {
  property: FlexContainerProperty;
  label: string;
  testId: string;
  termKey: TermKey;
  disabled?: boolean;
  hint?: string;
}

function ContainerSelect({
  property,
  label,
  testId,
  termKey,
  disabled,
  hint,
}: ContainerSelectProps) {
  const value = useFlexStore((s) => s[property]);
  const setContainer = useFlexStore((s) => s.setContainer);
  const id = useId();
  const hintId = `${id}-hint`;

  return (
    <Field id={id} label={label} termKey={termKey}>
      <select
        id={id}
        data-testid={testId}
        value={value}
        disabled={disabled}
        aria-describedby={hint ? hintId : undefined}
        onChange={(e) =>
          setContainer(property, e.target.value as FlexState[typeof property])
        }
        className="w-full rounded-md px-2 py-1 text-xs disabled:opacity-50"
        style={{
          backgroundColor: "var(--color-bg-tertiary)",
          border: "1px solid var(--color-border)",
          color: "var(--color-text)",
        }}
      >
        {OPTIONS[property].map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
      {hint && (
        <span
          id={hintId}
          className="text-[10px]"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {hint}
        </span>
      )}
    </Field>
  );
}

export default function FlexContainerControls() {
  const wrap = useFlexStore((s) => s.wrap);
  const gap = useFlexStore((s) => s.gap);
  const setGap = useFlexStore((s) => s.setGap);
  const gapRowId = useId();
  const gapColumnId = useId();
  const nowrap = wrap === "nowrap";

  return (
    <>
      <div>
        <h3
          className="mb-2 text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--color-text-muted)" }}
        >
          Container
        </h3>
        <div className="flex flex-col gap-2">
          <ContainerSelect
            property="direction"
            label="flex-direction"
            testId="flex-direction-select"
            termKey="flex-direction"
          />
          <ContainerSelect
            property="wrap"
            label="flex-wrap"
            testId="flex-wrap-select"
            termKey="flex-wrap"
          />
          <ContainerSelect
            property="justifyContent"
            label="justify-content"
            testId="flex-justify-select"
            termKey="flex-justify-content"
          />
          <ContainerSelect
            property="alignItems"
            label="align-items"
            testId="flex-align-items-select"
            termKey="flex-align-items"
          />
          <ContainerSelect
            property="alignContent"
            label="align-content"
            testId="flex-align-content-select"
            termKey="flex-align-content"
            disabled={nowrap}
            hint={nowrap ? "Only applies when wrapping" : undefined}
          />
        </div>
      </div>

      <div>
        <div className="mb-2 flex items-center gap-1.5">
          <h3
            className="text-xs font-semibold uppercase tracking-wider"
            style={{ color: "var(--color-text-muted)" }}
          >
            Gap (px)
          </h3>
          <InfoTip termKey="flex-gap" />
        </div>
        <div className="grid grid-cols-2 gap-2">
          <Field id={gapRowId} label="Row gap">
            <NumberField
              id={gapRowId}
              testId="flex-gap-row"
              value={gap.row}
              onCommit={(row) => setGap({ row })}
              min={0}
            />
          </Field>
          <Field id={gapColumnId} label="Column gap">
            <NumberField
              id={gapColumnId}
              testId="flex-gap-column"
              value={gap.column}
              onCommit={(column) => setGap({ column })}
              min={0}
            />
          </Field>
        </div>
      </div>
    </>
  );
}
