import { useModeStore } from "../../store/modeStore";
import type { EditorMode } from "../../store/modeStore";

const MODES: { mode: EditorMode; label: string }[] = [
  { mode: "grid", label: "Grid" },
  { mode: "flex", label: "Flexbox" },
];

/** Segmented control that picks which editor (Grid or Flexbox) is shown. */
export default function ModeSwitch() {
  const active = useModeStore((s) => s.mode);
  const setMode = useModeStore((s) => s.setMode);

  return (
    <div
      role="group"
      aria-label="Editor mode"
      className="flex gap-1 rounded-lg p-0.5"
      style={{ backgroundColor: "var(--color-bg-tertiary)" }}
    >
      {MODES.map(({ mode, label }) => (
        <button
          key={mode}
          type="button"
          data-testid={`mode-${mode}`}
          aria-pressed={active === mode}
          onClick={() => setMode(mode)}
          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
            active === mode
              ? "bg-[var(--color-bg)] hover:brightness-95"
              : "bg-transparent hover:bg-[var(--color-border)]"
          }`}
          style={{
            color:
              active === mode
                ? "var(--color-accent)"
                : "var(--color-text-secondary)",
            boxShadow: active === mode ? "var(--shadow-sm)" : "none",
          }}
        >
          {label}
        </button>
      ))}
    </div>
  );
}
