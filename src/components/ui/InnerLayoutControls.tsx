import { useEffect, useRef, useState } from "react";
import { focusWasLost } from "../../lib/focus";
import { itemDisplayLabel } from "../../lib/pageOutput";
import { findRootItem } from "../../lib/tree";
import { useEditor } from "../../store/editor";
import type { ContainerKind } from "../../types/layout";

export const KIND_NAMES: Record<ContainerKind, string> = {
  grid: "Grid",
  flex: "Flexbox",
};

const BUTTON_CLASS =
  "rounded-md px-2 py-1 text-xs font-medium transition hover:brightness-95";

/**
 * "Remove inner layout" with an inline confirm when the inner container has
 * items; an empty one is removed straight away.
 */
function RemoveInnerLayout({ itemId }: { itemId: string }) {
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
        className="flex flex-wrap items-center gap-2 rounded-md p-2"
        style={{
          backgroundColor: "var(--color-bg)",
          border: "1px solid var(--color-danger)",
        }}
      >
        <span
          className="text-xs font-medium"
          style={{ color: "var(--color-text)" }}
        >
          {`Remove ${count} ${count === 1 ? "item" : "items"}?`}
        </span>
        <div className="ml-auto flex gap-1.5">
          <button
            type="button"
            onClick={() => removeContainer(itemId)}
            className={`${BUTTON_CLASS} bg-[var(--color-bg-secondary)] hover:bg-[var(--color-border)]`}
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
            className={`${BUTTON_CLASS} hover:bg-[var(--color-border)]`}
            style={{
              border: "1px solid var(--color-border)",
              color: "var(--color-text)",
            }}
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <button
      ref={triggerRef}
      type="button"
      onClick={() => {
        if (count === 0) removeContainer(itemId);
        else setConfirming(true);
      }}
      className={`${BUTTON_CLASS} bg-[var(--color-bg)] hover:bg-[var(--color-border)]`}
      style={{
        border: "1px solid var(--color-border)",
        color: "var(--color-danger)",
      }}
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
        className="text-[11px]"
        style={{ color: "var(--color-text-secondary)" }}
      >
        {innerKind
          ? `Holds a ${KIND_NAMES[innerKind]} layout.`
          : "Nest a Grid or Flexbox layout inside this item."}
      </p>
      <button
        type="button"
        onClick={() => enterItem(itemId)}
        className={`${BUTTON_CLASS} bg-[var(--color-accent-bg)]`}
        style={{ color: "var(--color-accent)" }}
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
  const item = useEditor((s) =>
    s.editingItemId === null
      ? undefined
      : findRootItem(s.root, s.editingItemId),
  );
  const headingRef = useRef<HTMLHeadingElement>(null);

  const shownFor = item?.inner ? item.id : null;

  // After "Make it a Grid/Flexbox" its button is gone; give focus a home.
  useEffect(() => {
    if (shownFor !== null && focusWasLost()) headingRef.current?.focus();
  }, [shownFor]);

  if (!item?.inner) return null;

  return (
    <div
      className="flex flex-col gap-2 rounded-lg p-3"
      style={{
        backgroundColor: "var(--color-accent-bg)",
        border: "1px solid var(--color-border)",
      }}
    >
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="text-sm font-bold"
        style={{ color: "var(--color-accent)" }}
      >
        {`Inside ${itemDisplayLabel(item.label)} — ${KIND_NAMES[item.inner.kind]}`}
      </h2>
      <RemoveInnerLayout key={item.id} itemId={item.id} />
    </div>
  );
}
