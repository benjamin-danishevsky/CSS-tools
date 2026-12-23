import type { ReactNode } from "react";
import type { TermKey } from "../../lib/glossary";
import InfoTip from "../InfoTip";

interface SectionHeaderProps {
  title: string;
  /** Adds an InfoTip beside the title. */
  termKey?: TermKey;
  /** A control on the right, such as an "+ Add" button. */
  action?: ReactNode;
}

/** The small uppercase heading above each sidebar section. */
export function SectionHeader({ title, termKey, action }: SectionHeaderProps) {
  return (
    <div className="mb-2 flex items-center justify-between gap-2">
      <div className="flex items-center gap-1.5">
        <h3
          className="text-xs font-semibold uppercase tracking-wider"
          style={{ color: "var(--color-text-muted)" }}
        >
          {title}
        </h3>
        {termKey && <InfoTip termKey={termKey} />}
      </div>
      {action}
    </div>
  );
}
