import { useMemo, useState } from "react";
import { useFlexStore } from "../../store/flexStore";
import { useGridStore } from "../../store/gridStore";
import { useModeStore } from "../../store/modeStore";
import { generateCSS } from "../../lib/cssGenerator";
import { generateHTML } from "../../lib/htmlGenerator";
import { explainLayout } from "../../lib/explainLayout";
import { generateFlexCSS } from "../../lib/flexCssGenerator";
import { generateFlexHTML } from "../../lib/flexHtmlGenerator";
import { explainFlexLayout } from "../../lib/explainFlexLayout";
import { highlightCSS } from "./highlight";

type Tab = "css" | "html" | "explain";

const MONO_FONT =
  "'Fira Code', 'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, monospace";

export default function CodePanel() {
  const isFlex = useModeStore((s) => s.mode === "flex");
  const gridState = useGridStore((s) => s);
  const flexState = useFlexStore((s) => s);
  const [tab, setTab] = useState<Tab>("css");
  const [copied, setCopied] = useState(false);

  const css = useMemo(
    () => (isFlex ? generateFlexCSS(flexState) : generateCSS(gridState)),
    [isFlex, flexState, gridState],
  );
  const html = useMemo(
    () => (isFlex ? generateFlexHTML(flexState) : generateHTML(gridState)),
    [isFlex, flexState, gridState],
  );
  const explanation = useMemo(
    () => (isFlex ? explainFlexLayout(flexState) : explainLayout(gridState)),
    [isFlex, flexState, gridState],
  );
  const activeCode = tab === "html" ? html : css;

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(activeCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard unavailable — silently ignore.
    }
  }

  return (
    <aside
      className="flex w-[320px] shrink-0 flex-col"
      style={{
        borderLeft: "1px solid var(--color-border)",
        backgroundColor: "var(--color-bg-secondary)",
      }}
    >
      <div
        className="flex items-center justify-between gap-2 px-3 py-2"
        style={{ borderBottom: "1px solid var(--color-border)" }}
      >
        <div
          className="flex gap-1 rounded-lg p-0.5"
          style={{ backgroundColor: "var(--color-bg-tertiary)" }}
          role="tablist"
        >
          {(["css", "html", "explain"] as const).map((t) => (
            <button
              key={t}
              data-testid={`tab-${t}`}
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className="rounded-md px-2.5 py-1 text-xs font-semibold uppercase tracking-wide transition-colors"
              style={{
                backgroundColor: tab === t ? "var(--color-bg)" : "transparent",
                color:
                  tab === t ? "var(--color-accent)" : "var(--color-text-muted)",
                boxShadow: tab === t ? "var(--shadow-sm)" : "none",
              }}
            >
              {t}
            </button>
          ))}
        </div>

        {tab !== "explain" && (
          <button
            data-testid="copy-btn"
            onClick={handleCopy}
            className="rounded-md px-3 py-1.5 text-xs font-semibold transition-colors"
            style={{
              backgroundColor: copied
                ? "var(--color-success)"
                : "var(--color-accent)",
              color: "var(--color-on-accent)",
            }}
          >
            {copied ? "Copied!" : `Copy ${tab.toUpperCase()}`}
          </button>
        )}
      </div>

      <div className="flex-1 overflow-auto p-3">
        {tab === "explain" ? (
          <ul
            data-testid="code-output"
            className="flex flex-col gap-2.5 text-[13px] leading-snug"
            style={{ color: "var(--color-text-secondary)" }}
          >
            {explanation.map((sentence, i) => (
              <li key={i} className="flex gap-2">
                <span
                  aria-hidden="true"
                  style={{ color: "var(--color-accent)" }}
                >
                  •
                </span>
                <span>{sentence}</span>
              </li>
            ))}
          </ul>
        ) : (
          <pre
            data-testid="code-output"
            className="whitespace-pre text-xs leading-relaxed"
            style={{
              fontFamily: MONO_FONT,
              color: "var(--color-text)",
              margin: 0,
            }}
          >
            <code>{tab === "css" ? highlightCSS(css) : html}</code>
          </pre>
        )}
      </div>
    </aside>
  );
}
