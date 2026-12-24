import { useEffect, useId, useRef } from "react";
import { flushSync } from "react-dom";
import { useEditor, useFlexContainer } from "../../store/editor";
import { FLEX_ALIGN_ITEMS_VALUES, FLEX_BASIS_UNITS } from "../../types/flex";
import type { FlexBasisUnit, FlexItem } from "../../types/flex";
import { Field } from "../ui/Field";
import { InnerLayoutControls } from "../ui/InnerLayoutControls";
import { NumberField } from "../ui/NumberField";
import { Select } from "../ui/Select";
import { controlStyle } from "../ui/controlStyle";

/** No background here: an inline one would override the `hover:` classes. */
const BUTTON_STYLE = {
  border: "1px solid var(--color-border)",
  color: "var(--color-text)",
};

const REORDER_HINT = "Reordering is off while an item has an order value";

interface ItemEditorProps {
  item: FlexItem;
  onRemove: () => void;
}

export default function ItemEditor({ item, onRemove }: ItemEditorProps) {
  const items = useFlexContainer((c) => c.items);
  const updateFlexItem = useEditor((s) => s.updateFlexItem);
  const moveItem = useEditor((s) => s.moveItem);
  const earlierRef = useRef<HTMLButtonElement>(null);
  const laterRef = useRef<HTMLButtonElement>(null);
  const editorRef = useRef<HTMLDivElement>(null);
  const id = useId();

  // The editor is remounted per item, so this runs on each new selection.
  useEffect(() => {
    // Optional call: jsdom does not implement scrollIntoView.
    editorRef.current?.scrollIntoView?.({ block: "nearest" });
  }, []);

  const index = items.findIndex((i) => i.id === item.id);
  const reorderOff = items.some((i) => i.order !== 0);
  const isFirst = index === 0;
  const isLast = index === items.length - 1;

  function move(step: -1 | 1) {
    const to = index + step;
    flushSync(() => moveItem(index, to));
    // At an end the pressed button is disabled; hand focus to the other one.
    if (to === 0) laterRef.current?.focus();
    else if (to === items.length - 1) earlierRef.current?.focus();
  }

  function changeUnit(unit: FlexBasisUnit) {
    const { value, unit: previous } = item.basis;
    // Leaving `auto` with 0 would collapse the item.
    const collapses = previous === "auto" && unit !== "auto" && value === 0;
    updateFlexItem(item.id, {
      basis: { value: collapses ? 100 : value, unit },
    });
  }

  const moveButtons = [
    {
      ref: earlierRef,
      testId: "flex-item-move-up",
      label: "Move earlier",
      step: -1,
      disabled: reorderOff || isFirst,
    },
    {
      ref: laterRef,
      testId: "flex-item-move-down",
      label: "Move later",
      step: 1,
      disabled: reorderOff || isLast,
    },
  ] as const;

  return (
    <div
      ref={editorRef}
      className="mt-3 flex flex-col gap-2 rounded-lg p-3"
      style={{
        backgroundColor: "var(--color-bg-tertiary)",
        border: "1px solid var(--color-border)",
      }}
    >
      {/* First, so it shows without scrolling the sidebar. */}
      <InnerLayoutControls itemId={item.id} />

      <Field id={`${id}-label`} label="Label">
        <input
          id={`${id}-label`}
          data-testid="flex-item-label"
          type="text"
          value={item.label}
          onChange={(e) => updateFlexItem(item.id, { label: e.target.value })}
          className="w-full rounded-md px-2 py-1 text-xs"
          style={controlStyle()}
        />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field id={`${id}-grow`} label="flex-grow" termKey="flex-grow">
          <NumberField
            id={`${id}-grow`}
            testId="flex-item-grow"
            value={item.grow}
            onCommit={(grow) => updateFlexItem(item.id, { grow })}
            emptyValue={0}
            min={0}
          />
        </Field>
        <Field id={`${id}-shrink`} label="flex-shrink" termKey="flex-shrink">
          <NumberField
            id={`${id}-shrink`}
            testId="flex-item-shrink"
            value={item.shrink}
            onCommit={(shrink) => updateFlexItem(item.id, { shrink })}
            emptyValue={0}
            min={0}
          />
        </Field>
        <Field id={`${id}-basis`} label="flex-basis" termKey="flex-basis">
          <NumberField
            id={`${id}-basis`}
            testId="flex-item-basis-value"
            value={item.basis.value}
            disabled={item.basis.unit === "auto"}
            onCommit={(value) =>
              updateFlexItem(item.id, { basis: { ...item.basis, value } })
            }
            emptyValue={0}
            min={0}
          />
        </Field>
        <Select
          label="Basis unit"
          testId="flex-item-basis-unit"
          value={item.basis.unit}
          options={FLEX_BASIS_UNITS}
          onChange={changeUnit}
        />
        <Field id={`${id}-order`} label="order" termKey="order">
          <NumberField
            id={`${id}-order`}
            testId="flex-item-order"
            value={item.order}
            onCommit={(order) => updateFlexItem(item.id, { order })}
            emptyValue={0}
            step={1}
          />
        </Field>
        <Select
          label="align-self"
          termKey="flex-align-self"
          testId="flex-item-align-self"
          allowEmpty
          value={item.alignSelf}
          options={FLEX_ALIGN_ITEMS_VALUES}
          onChange={(alignSelf) => updateFlexItem(item.id, { alignSelf })}
        />
      </div>

      <div className="grid grid-cols-2 gap-2">
        {moveButtons.map((button) => (
          <button
            key={button.testId}
            ref={button.ref}
            type="button"
            data-testid={button.testId}
            disabled={button.disabled}
            aria-describedby={reorderOff ? `${id}-reorder` : undefined}
            onClick={() => move(button.step)}
            className="rounded-md bg-[var(--color-bg)] px-2 py-1 text-xs font-medium transition-colors enabled:hover:bg-[var(--color-border)] disabled:cursor-not-allowed disabled:opacity-50"
            style={BUTTON_STYLE}
          >
            {button.label}
          </button>
        ))}
      </div>
      {reorderOff && (
        <p
          id={`${id}-reorder`}
          className="text-[10px]"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {REORDER_HINT}
        </p>
      )}

      <button
        type="button"
        data-testid="flex-item-remove"
        onClick={onRemove}
        className="rounded-md bg-[var(--color-bg)] px-2 py-1 text-xs font-medium transition-colors hover:bg-[var(--color-border)]"
        style={{ ...BUTTON_STYLE, color: "var(--color-danger)" }}
      >
        Remove item
      </button>
    </div>
  );
}
