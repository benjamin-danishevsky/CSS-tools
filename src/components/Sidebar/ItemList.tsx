import { useEffect, useId, useRef } from "react";
import type { ReactNode } from "react";
import { useEditor, useGridContainer } from "../../store/editor";
import { ALIGNMENT_VALUES } from "../../types/grid";
import InfoTip from "../InfoTip";
import { Field } from "../ui/Field";
import { InnerLayoutControls } from "../ui/InnerLayoutControls";
import { ItemRow } from "../ui/ItemRow";
import { NumberField } from "../ui/NumberField";
import { SectionHeader } from "../ui/SectionHeader";
import { Select } from "../ui/Select";

const POSITION_FIELDS = [
  { key: "gridColumnStart", label: "col start", testId: "item-col-start" },
  { key: "gridColumnEnd", label: "col end", testId: "item-col-end" },
  { key: "gridRowStart", label: "row start", testId: "item-row-start" },
  { key: "gridRowEnd", label: "row end", testId: "item-row-end" },
] as const;

/**
 * The selected item's editor. It is remounted per item, so it scrolls itself
 * into view on each new selection (not on edits): at 1024×768 it would
 * otherwise sit below the fold, with "Edit inside" out of sight.
 */
function ItemEditorPanel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Optional call: jsdom does not implement scrollIntoView.
    ref.current?.scrollIntoView?.({ block: "nearest" });
  }, []);

  return (
    <div
      ref={ref}
      className="mt-3 flex flex-col gap-2 rounded-lg p-3"
      style={{
        backgroundColor: "var(--color-bg-tertiary)",
        border: "1px solid var(--color-border)",
      }}
    >
      {children}
    </div>
  );
}

export default function ItemList() {
  const items = useGridContainer((c) => c.items);
  const selectedItemId = useEditor((s) => s.selectedItemId);
  const selectItem = useEditor((s) => s.selectItem);
  const addItem = useEditor((s) => s.addItem);
  const updateGridItem = useEditor((s) => s.updateGridItem);
  const removeItem = useEditor((s) => s.removeItem);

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
      <SectionHeader
        title="Items"
        action={
          <button
            ref={addRef}
            type="button"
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
                className="flex h-6 w-6 items-center justify-center rounded text-xs transition-colors hover:bg-[var(--color-border)]"
                style={{ color: "var(--color-danger)" }}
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
                    updateGridItem(selectedItem.id, { [key]: line })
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
