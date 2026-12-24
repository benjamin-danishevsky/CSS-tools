import { useRef } from "react";
import { useEditor, useFlexContainer } from "../../store/editor";
import { ItemRow } from "../ui/ItemRow";
import { SectionHeader } from "../ui/SectionHeader";
import ItemEditor from "./ItemEditor";

export default function FlexItemList() {
  const items = useFlexContainer((c) => c.items);
  const selectedItemId = useEditor((s) => s.selectedItemId);
  const selectItem = useEditor((s) => s.selectItem);
  const addItem = useEditor((s) => s.addItem);
  const removeItem = useEditor((s) => s.removeItem);
  const addRef = useRef<HTMLButtonElement>(null);

  // Undo can leave the selection pointing at an item that no longer exists.
  const selectedItem = items.find((i) => i.id === selectedItemId);

  return (
    <div>
      <SectionHeader
        title="Items"
        action={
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
            testId="flex-item-row"
          />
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
