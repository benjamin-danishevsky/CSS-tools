import type { ReactNode } from "react";
import type { TermKey } from "../../lib/glossary";
import InfoTip from "../InfoTip";

interface FieldProps {
  id: string;
  label: string;
  termKey?: TermKey;
  children: ReactNode;
}

/**
 * A labelled control. The InfoTip sits beside the `<label>`, not inside it:
 * inside, its button would become the labelled element instead of the control.
 */
export function Field({ id, label, termKey, children }: FieldProps) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5">
      <span className="flex items-center gap-1">
        <label
          htmlFor={id}
          className="text-[10px]"
          style={{ color: "var(--color-text-secondary)" }}
        >
          {label}
        </label>
        {termKey && <InfoTip termKey={termKey} />}
      </span>
      {children}
    </div>
  );
}
