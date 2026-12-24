import { useEffect, useRef } from "react";
import type { ReactNode } from "react";

/**
 * The box around the selected item's editor, in both sidebars. Mount it with
 * `key={item.id}` so it remounts per item: it then scrolls itself into view on
 * each new selection (not on edits). At 1024×768 the editor would otherwise
 * sit below the fold, with "Edit inside" out of sight.
 */
export function ItemEditorPanel({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    // Optional call: jsdom does not implement scrollIntoView.
    ref.current?.scrollIntoView?.({ block: "nearest" });
  }, []);

  return (
    <div
      ref={ref}
      className="mt-3 flex flex-col gap-2 rounded-lg p-3 bg-surface-tertiary border border-border"
    >
      {children}
    </div>
  );
}
