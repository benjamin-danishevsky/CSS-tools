import { useEffect, useRef, useState } from "react";
import { focusWasLost } from "../../lib/focus";
import { itemDisplayLabel } from "../../lib/pageOutput";
import { findRootItem } from "../../lib/tree";
import { useEditingItem, useEditor } from "../../store/editor";
import type { ContainerKind } from "../../types/layout";

// Display names for the two container kinds.
export const KIND_NAMES: Record<ContainerKind, string> = {
  grid: "Grid",
  flex: "Flexbox",
};

// Shared look of the buttons in these controls.
const BUTTON_CLASS =
  "rounded-md px-2 py-1 text-xs font-medium transition hover:brightness-95";

/**
 * "Remove inner layout" with an inline confirm when the inner container has
 * items; an empty one is removed straight away.
 */
function RemoveInnerLayout({ itemId }: { itemId: string }) {
  // How many items the inner layout holds, and whether the confirm is open.
  const count = useEditor(
    (s) => findRootItem(s.root, itemId)?.inner?.items.length ?? 0,
  );
  const removeContainer = useEditor((s) => s.removeContainer);
  const [confirming, setConfirming] = useState(false);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const shown = useRef(confirming);

  // Keep keyboard focus on the control that replaced the pressed one. Only a
  // real change moves focus (StrictMode runs mount effects twice).
  useEffect(() => {
    if (shown.current === confirming) return;
    shown.current = confirming;
    (confirming ? cancelRef : triggerRef).current?.focus();
  }, [confirming]);

  // The confirm: "Remove N items?" with Remove and Cancel.
  if (confirming) {
    return (
      <div
        role="group"
        aria-label="Confirm removing the inner layout"
        onKeyDown={(e) => {
          if (e.key !== "Escape") return;
          // Claim the key: Escape closes the confirm, not the item.
          e.preventDefault();
          setConfirming(false);
        }}
        className="flex flex-wrap items-center gap-2 rounded-md p-2 bg-surface border border-danger"
      >
        <span
          className="text-xs font-medium text-fg"
        >
          {`Remove ${count} ${count === 1 ? "item" : "items"}?`}
        </span>
        <div className="ml-auto flex gap-1.5">
          <button
            type="button"
            onClick={() => removeContainer(itemId)}
            className={`${BUTTON_CLASS} bg-surface-secondary hover:bg-border`}
            style={{
              border: "1px solid var(--color-danger)",
              color: "var(--color-danger)",
              fontWeight: 600,
            }}
          >
            Remove
          </button>
          <button
            ref={cancelRef}
            type="button"
            onClick={() => setConfirming(false)}
            className={`border border-border text-fg ${BUTTON_CLASS} hover:bg-border`}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  // Not confirming: the "Remove inner layout" button.
  return (
    <button
      ref={triggerRef}
      type="button"
      onClick={() => {
        if (count === 0) removeContainer(itemId);
        else setConfirming(true);
      }}
      className={`border border-border text-danger ${BUTTON_CLASS} bg-surface hover:bg-border`}
    >
      Remove inner layout
    </button>
  );
}

/**
 * Page level only: in the selected root item's sidebar editor, a way into the
 * item, and a way to drop its inner layout when it has one.
 */
export function InnerLayoutControls({ itemId }: { itemId: string }) {
  const atPageLevel = useEditor((s) => s.editingItemId === null);
  const innerKind = useEditor((s) => findRootItem(s.root, itemId)?.inner?.kind);
  const enterItem = useEditor((s) => s.enterItem);
  if (!atPageLevel) return null;

  return (
    <div className="flex flex-col gap-2">
      <p
        className="text-[11px] text-fg-secondary"
      >
        {innerKind
          ? `Holds a ${KIND_NAMES[innerKind]} layout.`
          : "Nest a Grid or Flexbox layout inside this item."}
      </p>
      <button
        type="button"
        onClick={() => enterItem(itemId)}
        className={`text-accent ${BUTTON_CLASS} bg-accent-bg`}
      >
        Edit inside
      </button>
      {/* Remount per item so an open confirm never carries over. */}
      {innerKind && <RemoveInnerLayout key={itemId} itemId={itemId} />}
    </div>
  );
}

/** Drilled in: the sidebar's "Inside <label> — Grid/Flexbox" header. */
export function InsideHeader() {
  const item = useEditingItem();
  const headingRef = useRef<HTMLHeadingElement>(null);

  // The item whose header is shown; null while it has no inner layout.
  const shownFor = item?.inner ? item.id : null;

  // After "Make it a Grid/Flexbox" its button is gone; give focus a home.
  useEffect(() => {
    if (shownFor !== null && focusWasLost()) headingRef.current?.focus();
  }, [shownFor]);

  if (!item?.inner) return null;

  return (
    <div
      className="flex flex-col gap-2 rounded-lg p-3 bg-accent-bg border border-border"
    >
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-sm font-bold text-accent"
      >
        {`Inside ${itemDisplayLabel(item.label)} — ${KIND_NAMES[item.inner.kind]}`}
      </h2>
      <RemoveInnerLayout key={item.id} itemId={item.id} />
    </div>
  );
}
