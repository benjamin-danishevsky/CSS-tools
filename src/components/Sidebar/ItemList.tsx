import { useId, useRef } from "react";
import { useEditor, useGridContainer } from "../../store/editor";
import { ALIGNMENT_VALUES } from "../../types/grid";
import InfoTip from "../InfoTip";
import { Field } from "../ui/Field";
import { InnerLayoutControls } from "../ui/InnerLayoutControls";
import { ItemEditorPanel } from "../ui/ItemEditorPanel";
import { ItemRow } from "../ui/ItemRow";
import { NumberField } from "../ui/NumberField";
import { SectionHeader } from "../ui/SectionHeader";
import { Select } from "../ui/Select";

// The four line-number inputs in the item editor's Position section.
const POSITION_FIELDS = [
  { key: "gridColumnStart", label: "col start", testId: "item-col-start" },
  { key: "gridColumnEnd", label: "col end", testId: "item-col-end" },
  { key: "gridRowStart", label: "row start", testId: "item-row-start" },
  { key: "gridRowEnd", label: "row end", testId: "item-row-end" },
] as const;

export default function ItemList() {
  // Store state and actions for the grid's items.
  const items = useGridContainer((c) => c.items);
  const selectedItemId = useEditor((s) => s.selectedItemId);
  const selectItem = useEditor((s) => s.selectItem);
  const addItem = useEditor((s) => s.addItem);
  const updateGridItem = useEditor((s) => s.updateGridItem);
  const removeItem = useEditor((s) => s.removeItem);

  // The selected item, and refs used to move focus after a removal.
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

  // Render: header with Add Item, the item list, then the selected item's editor.
  return (
    <div>
      <SectionHeader
        title="Items"
        action={
          <button
            ref={addRef}
            type="button"
            data-testid="add-item-btn"
            onClick={() => addItem()}
            className="flex items-center justify-center rounded-md bg-accent-bg px-2 py-1 text-xs font-medium text-accent transition hover:brightness-95"
          >
            + Add Item
          </button>
        }
      />

      {/* role="list": Tailwind's list-style: none makes Safari drop list semantics */}
      <ul role="list" className="flex flex-col gap-1">
        {items.map((item) => (
          <ItemRow
            key={item.id}
            label={item.label}
            color={item.color}
            selected={item.id === selectedItemId}
            onSelect={() => selectItem(item.id)}
            testId={`sidebar-item-${item.id}`}
            buttonRef={(el) => {
              if (el) rowRefs.current.set(item.id, el);
              else rowRefs.current.delete(item.id);
            }}
            remove={
              <button
                type="button"
                data-testid={`remove-item-${item.id}`}
                onClick={() => removeAndKeepFocus(item.id)}
                className="flex h-6 w-6 items-center justify-center rounded text-xs transition-colors hover:bg-border text-danger"
                aria-label={`Remove ${item.label || "Untitled item"}`}
              >
                ×
              </button>
            }
          />
        ))}
      </ul>

      {selectedItem && (
        <ItemEditorPanel
          // Remount per item so half-typed text never carries over.
          key={selectedItem.id}
        >
          {/* First, so it shows without scrolling the sidebar. */}
          <InnerLayoutControls itemId={selectedItem.id} />

          {/* Position: start and end grid lines for the column and row. */}
          <div className="flex items-center gap-1.5">
            <h4
              className="text-[10px] font-semibold uppercase tracking-wider text-fg-muted"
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
                    updateGridItem(selectedItem.id, { [key]: line })
                  }
                  min={1}
                  inset
                />
              </Field>
            ))}
          </div>

          {/* Self alignment: justify-self and align-self for this item. */}
          <div className="mt-1 flex items-center gap-1.5">
            <h4
              className="text-[10px] font-semibold uppercase tracking-wider text-fg-muted"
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
                updateGridItem(selectedItem.id, { justifySelf })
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
                updateGridItem(selectedItem.id, { alignSelf })
              }
              inset
            />
          </div>
        </ItemEditorPanel>
      )}
    </div>
  );
}
