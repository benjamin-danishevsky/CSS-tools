import type { ReactNode, Ref } from "react";

interface ItemRowProps {
  label: string;
  color: string;
  selected: boolean;
  onSelect: () => void;
  testId: string;
  buttonRef?: Ref<HTMLButtonElement>;
  /** A control on the right of the row, kept outside the select button. */
  remove?: ReactNode;
}

/**
 * One row of an item list: a colour swatch and label inside a toggle button.
 * Render it inside a `<ul>`. Backgrounds are classes, not inline styles, so
 * the hover classes can apply. Hover comes from the `<li>` (`group-hover:`) so
 * the row stays highlighted while the pointer is on the remove control.
 */
export function ItemRow({
  label,
  color,
  selected,
  onSelect,
  testId,
  buttonRef,
  remove,
}: ItemRowProps) {
  return (
    <li className="group relative">
      <button
        ref={buttonRef}
        type="button"
        data-testid={testId}
        aria-pressed={selected}
        onClick={onSelect}
        className={`flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left text-xs transition ${
          selected
            ? "bg-[var(--color-accent-bg)] group-hover:brightness-95"
            : "bg-transparent group-hover:bg-[var(--color-bg-tertiary)]"
        } ${remove ? "pr-8" : ""}`}
        style={{ color: "var(--color-text)" }}
      >
        <span
          aria-hidden="true"
          className="h-3 w-3 shrink-0 rounded-sm"
          style={{ backgroundColor: color }}
        />
        <span className="flex-1 truncate">{label || "Untitled item"}</span>
      </button>
      {remove && (
        <span className="absolute inset-y-0 right-1 flex items-center">
          {remove}
        </span>
      )}
    </li>
  );
}
