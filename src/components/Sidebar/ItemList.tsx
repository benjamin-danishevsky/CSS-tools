import { useId, useRef } from "react";
import { useGridStore } from "../../store/gridStore";
import { ALIGNMENT_VALUES } from "../../types/grid";
import InfoTip from "../InfoTip";
import { Field } from "../ui/Field";
import { NumberField } from "../ui/NumberField";
import { Select } from "../ui/Select";

const POSITION_FIELDS = [
  { key: "gridColumnStart", label: "col start", testId: "item-col-start" },
  { key: "gridColumnEnd", label: "col end", testId: "item-col-end" },
  { key: "gridRowStart", label: "row start", testId: "item-row-start" },
  { key: "gridRowEnd", label: "row end", testId: "item-row-end" },
] as const;

export default function ItemList() {
  const items = useGridStore((s) => s.items);
  const selectedItemId = useGridStore((s) => s.selectedItemId);
  const selectItem = useGridStore((s) => s.selectItem);
  const addItem = useGridStore((s) => s.addItem);
  const updateItem = useGridStore((s) => s.updateItem);
  const removeItem = useGridStore((s) => s.removeItem);

  const selectedItem = items.find((i) => i.id === selectedItemId);
  const addRef = useRef<HTMLButtonElement>(null);
  const rowRefs = useRef(new Map<string, HTMLButtonElement>());
  const editorId = useId();

  /** Remove an item and keep keyboard focus nearby instead of on <body>. */
  function removeAndKeepFocus(id: string) {
    const index = items.findIndex((i) => i.id === id);
    const neighbour = items[index + 1] ?? items[index - 1];
    removeItem(id);
    const target = neighbour ? rowRefs.current.get(neighbour.id) : null;
    (target ?? addRef.current)?.focus();
  }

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
          data-testid="add-item-btn"
          onClick={() => addItem()}
          className="flex items-center justify-center rounded-md px-2 py-1 text-xs font-medium transition-colors"
          style={{
            backgroundColor: "var(--color-accent-bg)",
            color: "var(--color-accent)",
          }}
        >
          + Add Item
        </button>
      </div>

      <div className="flex flex-col gap-1">
        {items.map((item) => {
          const isSelected = item.id === selectedItemId;
          return (
            <div
              key={item.id}
              className="flex items-center gap-1 rounded-md transition-colors"
              style={{
                backgroundColor: isSelected
                  ? "var(--color-accent-bg)"
                  : "transparent",
              }}
            >
              <button
                type="button"
                ref={(el) => {
                  if (el) rowRefs.current.set(item.id, el);
                  else rowRefs.current.delete(item.id);
                }}
                data-testid={`sidebar-item-${item.id}`}
                aria-pressed={isSelected}
                onClick={() => selectItem(item.id)}
                className="flex min-w-0 flex-1 cursor-pointer items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs"
                style={{ color: "var(--color-text)" }}
              >
                <span
                  aria-hidden="true"
                  className="h-3 w-3 shrink-0 rounded-sm"
                  style={{ backgroundColor: item.color }}
                />
                <span className="flex-1 truncate">{item.label}</span>
              </button>
              <button
                type="button"
                data-testid={`remove-item-${item.id}`}
                onClick={() => removeAndKeepFocus(item.id)}
                className="mr-1 rounded px-1 text-xs transition-colors"
                style={{ color: "var(--color-danger)" }}
                aria-label={`Remove ${item.label}`}
              >
                ×
              </button>
            </div>
          );
        })}
      </div>

      {selectedItem && (
        <div
          // Remount per item so half-typed text never carries over.
          key={selectedItem.id}
          className="mt-3 flex flex-col gap-2 rounded-lg p-3"
          style={{
            backgroundColor: "var(--color-bg-tertiary)",
            border: "1px solid var(--color-border)",
          }}
        >
          <div className="flex items-center gap-1.5">
            <h4
              className="text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: "var(--color-text-muted)" }}
            >
              Position
            </h4>
            <InfoTip termKey="grid-lines" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            {POSITION_FIELDS.map(({ key, label, testId }) => (
              <Field key={key} id={`${editorId}-${key}`} label={label}>
                <NumberField
                  id={`${editorId}-${key}`}
                  testId={testId}
                  value={selectedItem[key]}
                  onCommit={(line) =>
                    updateItem(selectedItem.id, { [key]: line })
                  }
                  min={1}
                  inset
                />
              </Field>
            ))}
          </div>

          <div className="mt-1 flex items-center gap-1.5">
            <h4
              className="text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: "var(--color-text-muted)" }}
            >
              Self Alignment
            </h4>
            <InfoTip termKey="self-align" />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <Select
              label="justify-self"
              testId="item-justify-self"
              allowEmpty
              value={selectedItem.justifySelf}
              options={ALIGNMENT_VALUES}
              onChange={(justifySelf) =>
                updateItem(selectedItem.id, { justifySelf })
              }
              inset
            />
            <Select
              label="align-self"
              testId="item-align-self"
              allowEmpty
              value={selectedItem.alignSelf}
              options={ALIGNMENT_VALUES}
              onChange={(alignSelf) =>
                updateItem(selectedItem.id, { alignSelf })
              }
              inset
            />
          </div>
        </div>
      )}
    </div>
  );
}
