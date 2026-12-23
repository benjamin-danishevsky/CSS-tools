import { useState } from "react";
import { controlStyle } from "./controlStyle";

interface NumberFieldProps {
  id?: string;
  testId: string;
  value: number;
  onCommit: (value: number) => void;
  min?: number;
  step?: number;
  disabled?: boolean;
  /** Name for a field with no visible `<label>`. */
  ariaLabel?: string;
  /**
   * What an emptied field commits. Leave it out and an empty field commits
   * nothing, so clearing a field to retype it never changes the layout.
   */
  emptyValue?: number;
  /** Darker background, for a field inside a tertiary card. */
  inset?: boolean;
  /** Width classes; the field fills its container by default. */
  className?: string;
}

/** Typed text, and the stored value it was typed over. */
interface Draft {
  text: string;
  base: number;
}

/**
 * A number input that keeps the typed text while editing, so that clearing the
 * field or typing "-1" is not overwritten by the stored value. Only a finite
 * number is committed (and an empty field, when `emptyValue` is given). The
 * store sanitises every value; on blur the field shows what was stored.
 */
export function NumberField({
  id,
  testId,
  value,
  onCommit,
  min,
  step,
  disabled,
  ariaLabel,
  emptyValue,
  inset,
  className = "w-full",
}: NumberFieldProps) {
  const [draft, setDraft] = useState<Draft | null>(null);

  // Typed text is shown only while it still matches the stored value. A
  // rejected or truncated entry, or an undo, shows what the store holds.
  const showDraft =
    draft !== null &&
    (draft.text === "" ? value === draft.base : Number(draft.text) === value);
  const text = showDraft ? draft.text : String(value);

  function handleChange(raw: string) {
    if (raw === "") {
      setDraft({ text: raw, base: emptyValue ?? value });
      if (emptyValue !== undefined) onCommit(emptyValue);
      return;
    }
    setDraft({ text: raw, base: value });
    const next = Number(raw);
    if (Number.isFinite(next)) onCommit(next);
  }

  return (
    <input
      id={id}
      data-testid={testId}
      aria-label={ariaLabel}
      type="number"
      value={disabled ? "" : text}
      disabled={disabled}
      min={min}
      step={step}
      onChange={(e) => handleChange(e.target.value)}
      onBlur={() => setDraft(null)}
      className={`${className} min-w-0 rounded-md px-2 py-1 text-xs disabled:opacity-50`}
      style={controlStyle(inset)}
    />
  );
}
