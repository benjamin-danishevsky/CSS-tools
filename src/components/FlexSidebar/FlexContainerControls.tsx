import { useId } from "react";
import { useFlexStore } from "../../store/flexStore";
import {
  FLEX_ALIGN_CONTENT_VALUES,
  FLEX_ALIGN_ITEMS_VALUES,
  FLEX_DIRECTIONS,
  FLEX_JUSTIFY_CONTENT_VALUES,
  FLEX_WRAPS,
} from "../../types/flex";
import type { FlexContainerProperty, FlexState } from "../../types/flex";
import type { TermKey } from "../../lib/glossary";
import InfoTip from "../InfoTip";
import { Field } from "../ui/Field";
import { NumberField } from "../ui/NumberField";
import { Select } from "../ui/Select";

type ContainerOptions = {
  [K in FlexContainerProperty]: readonly FlexState[K][];
};

const OPTIONS: ContainerOptions = {
  direction: FLEX_DIRECTIONS,
  wrap: FLEX_WRAPS,
  justifyContent: FLEX_JUSTIFY_CONTENT_VALUES,
  alignItems: FLEX_ALIGN_ITEMS_VALUES,
  alignContent: FLEX_ALIGN_CONTENT_VALUES,
};

interface ContainerSelectProps<K extends FlexContainerProperty> {
  property: K;
  label: string;
  testId: string;
  termKey: TermKey;
  disabled?: boolean;
  hint?: string;
}

function ContainerSelect<K extends FlexContainerProperty>({
  property,
  label,
  testId,
  termKey,
  disabled,
  hint,
}: ContainerSelectProps<K>) {
  const value = useFlexStore((s) => s[property]);
  const setContainer = useFlexStore((s) => s.setContainer);

  return (
    <Select
      label={label}
      termKey={termKey}
      testId={testId}
      value={value}
      options={OPTIONS[property]}
      onChange={(next) => setContainer(property, next)}
      disabled={disabled}
      hint={hint}
    />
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
              emptyValue={0}
              min={0}
            />
          </Field>
          <Field id={gapColumnId} label="Column gap">
            <NumberField
              id={gapColumnId}
              testId="flex-gap-column"
              value={gap.column}
              onCommit={(column) => setGap({ column })}
              emptyValue={0}
              min={0}
            />
          </Field>
        </div>
      </div>
    </>
  );
}
