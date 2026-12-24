import { useId } from "react";
import { useEditor, useFlexContainer } from "../../store/editor";
import {
  FLEX_ALIGN_CONTENT_VALUES,
  FLEX_ALIGN_ITEMS_VALUES,
  FLEX_DIRECTIONS,
  FLEX_JUSTIFY_CONTENT_VALUES,
  FLEX_WRAPS,
} from "../../types/flex";
import type { FlexContainerProperty, FlexState } from "../../types/flex";
import type { TermKey } from "../../lib/glossary";
import { Field } from "../ui/Field";
import { NumberField } from "../ui/NumberField";
import { SectionHeader } from "../ui/SectionHeader";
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
  const value = useFlexContainer((c): FlexState[K] => {
    // Widened in two steps: TypeScript cannot index the container by a
    // generic K directly.
    const settings: Pick<FlexState, FlexContainerProperty> = c;
    const narrowed: Pick<FlexState, K> = settings;
    return narrowed[property];
  });
  const setContainer = useEditor((s) => s.setContainer);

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
  const wrap = useFlexContainer((c) => c.wrap);
  const gap = useFlexContainer((c) => c.gap);
  const setGap = useEditor((s) => s.setGap);
  const gapRowId = useId();
  const gapColumnId = useId();
  const nowrap = wrap === "nowrap";

  return (
    <>
      <div>
        <SectionHeader title="Container" />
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
        <SectionHeader title="Gap (px)" termKey="flex-gap" />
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
