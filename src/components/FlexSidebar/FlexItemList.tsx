import { useEffect, useId, useRef } from "react";
import { flushSync } from "react-dom";
import { useFlexStore } from "../../store/flexStore";
import type { FlexAlignItems, FlexBasisUnit, FlexItem } from "../../types/flex";
import { Field } from "../ui/Field";
import { NumberField } from "../ui/NumberField";

const BASIS_UNITS: readonly FlexBasisUnit[] = ["auto", "px", "%"];
const SELF_VALUES: readonly (FlexAlignItems | "")[] = [
  "",
  "flex-start",
  "flex-end",
  "center",
  "stretch",
  "baseline",
];

const CONTROL_STYLE = {
  backgroundColor: "var(--color-bg-tertiary)",
  border: "1px solid var(--color-border)",
  color: "var(--color-text)",
};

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

function ItemEditor({ item, onRemove }: ItemEditorProps) {
  const items = useFlexStore((s) => s.items);
  const updateItem = useFlexStore((s) => s.updateItem);
  const moveItem = useFlexStore((s) => s.moveItem);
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
    updateItem(item.id, { basis: { value: collapses ? 100 : value, unit } });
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
      <Field id={`${id}-label`} label="Label">
        <input
          id={`${id}-label`}
          data-testid="flex-item-label"
          type="text"
          value={item.label}
          onChange={(e) => updateItem(item.id, { label: e.target.value })}
          className="w-full rounded-md px-2 py-1 text-xs"
          style={CONTROL_STYLE}
        />
      </Field>

      <div className="grid grid-cols-2 gap-2">
        <Field id={`${id}-grow`} label="flex-grow" termKey="flex-grow">
          <NumberField
            id={`${id}-grow`}
            testId="flex-item-grow"
            value={item.grow}
            onCommit={(grow) => updateItem(item.id, { grow })}
            min={0}
          />
        </Field>
        <Field id={`${id}-shrink`} label="flex-shrink" termKey="flex-shrink">
          <NumberField
            id={`${id}-shrink`}
            testId="flex-item-shrink"
            value={item.shrink}
            onCommit={(shrink) => updateItem(item.id, { shrink })}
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
              updateItem(item.id, { basis: { ...item.basis, value } })
            }
            min={0}
          />
        </Field>
        <Field id={`${id}-unit`} label="Basis unit">
          <select
            id={`${id}-unit`}
            data-testid="flex-item-basis-unit"
            value={item.basis.unit}
            onChange={(e) => changeUnit(e.target.value as FlexBasisUnit)}
            className="w-full rounded-md px-2 py-1 text-xs"
            style={CONTROL_STYLE}
          >
            {BASIS_UNITS.map((unit) => (
              <option key={unit} value={unit}>
                {unit}
              </option>
            ))}
          </select>
        </Field>
        <Field id={`${id}-order`} label="order" termKey="order">
          <NumberField
            id={`${id}-order`}
            testId="flex-item-order"
            value={item.order}
            onCommit={(order) => updateItem(item.id, { order })}
            step={1}
          />
        </Field>
        <Field id={`${id}-self`} label="align-self" termKey="flex-align-self">
          <select
            id={`${id}-self`}
            data-testid="flex-item-align-self"
            value={item.alignSelf ?? ""}
            onChange={(e) =>
              updateItem(item.id, {
                alignSelf: (e.target.value || undefined) as
                  FlexAlignItems | undefined,
              })
            }
            className="w-full rounded-md px-2 py-1 text-xs"
            style={CONTROL_STYLE}
          >
            {SELF_VALUES.map((value) => (
              <option key={value} value={value}>
                {value || "—"}
              </option>
            ))}
          </select>
        </Field>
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

export default function FlexItemList() {
  const items = useFlexStore((s) => s.items);
  const selectedItemId = useFlexStore((s) => s.selectedItemId);
  const selectItem = useFlexStore((s) => s.selectItem);
  const addItem = useFlexStore((s) => s.addItem);
  const removeItem = useFlexStore((s) => s.removeItem);
  const addRef = useRef<HTMLButtonElement>(null);

  // Undo can leave the selection pointing at an item that no longer exists.
  const selectedItem = items.find((i) => i.id === selectedItemId);

  return (
    <div>
      <div className="mb-2 flex items-center justify-between">
        <h3
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--color-text-muted)" }}
        >
          Items
        </h3>
        <button
          ref={addRef}
          type="button"
          data-testid="flex-add-item-btn"
          aria-label="Add item"
          onClick={() => addItem()}
          className="flex items-center justify-center rounded-md bg-[var(--color-accent-bg)] px-2 py-1 text-xs font-medium transition hover:brightness-95"
          style={{ color: "var(--color-accent)" }}
        >
          + Add Item
        </button>
      </div>

      <ul className="flex flex-col gap-1">
        {items.map((item) => (
          <li key={item.id}>
            <button
              type="button"
              data-testid="flex-item-row"
              aria-pressed={item.id === selectedItemId}
              onClick={() => selectItem(item.id)}
              className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition ${
                item.id === selectedItemId
                  ? "bg-[var(--color-accent-bg)] hover:brightness-95"
                  : "bg-transparent hover:bg-[var(--color-bg-tertiary)]"
              }`}
              style={{ color: "var(--color-text)" }}
            >
              <span
                aria-hidden="true"
                className="h-3 w-3 shrink-0 rounded-sm"
                style={{ backgroundColor: item.color }}
              />
              <span className="flex-1 truncate">
                {item.label || "Untitled item"}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {selectedItem && (
        <ItemEditor
          // Remount per item so half-typed text never carries over.
          key={selectedItem.id}
          item={selectedItem}
          onRemove={() => {
            removeItem(selectedItem.id);
            addRef.current?.focus();
          }}
        />
      )}
    </div>
  );
}
