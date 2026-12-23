import { useState } from "react";

interface NumberFieldProps {
  id: string;
  testId: string;
  value: number;
  onCommit: (value: number) => void;
  min?: number;
  step?: number;
  disabled?: boolean;
}

/**
 * A number input that keeps the typed text while editing, so that clearing the
 * field or typing "-1" is not overwritten by the stored 0. The store sanitises
 * every value; on blur the field shows what was stored.
 */
export function NumberField({
  id,
  testId,
  value,
  onCommit,
  min,
  step,
  disabled,
}: NumberFieldProps) {
  const [draft, setDraft] = useState<string | null>(null);

  // Typed text is shown only while it means the stored value. A rejected or
  // truncated entry, or an undo, shows what the store holds.
  const text =
    draft !== null && Number(draft) === value ? draft : String(value);

  return (
    <input
      id={id}
      data-testid={testId}
      type="number"
      value={disabled ? "" : text}
      disabled={disabled}
      min={min}
      step={step}
      onChange={(e) => {
        setDraft(e.target.value);
        onCommit(Number(e.target.value));
      }}
      onBlur={() => setDraft(null)}
      className="w-full min-w-0 rounded-md px-2 py-1 text-xs disabled:opacity-50"
      style={{
        backgroundColor: "var(--color-bg-tertiary)",
        border: "1px solid var(--color-border)",
        color: "var(--color-text)",
      }}
    />
  );
}
