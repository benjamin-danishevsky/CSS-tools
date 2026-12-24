import { useStore } from "zustand";
import {
  useActiveContainer,
  useActivePageStore,
  useEditor,
} from "../../store/editor";
import { useTheme } from "../../lib/useTheme";
import ModeSwitch from "./ModeSwitch";
import PresetMenu from "./PresetMenu";

export default function Toolbar() {
  // Undo, redo and reset act on the active mode's page.
  const store = useActivePageStore();
  const reset = useEditor((s) => s.reset);
  const undo = useEditor((s) => s.undo);
  const redo = useEditor((s) => s.redo);
  const canUndo = useStore(store.temporal, (s) => s.pastStates.length > 0);
  const canRedo = useStore(store.temporal, (s) => s.futureStates.length > 0);
  const { isDark, toggle } = useTheme();
  // Nothing to reset in an entered item that has no inner layout yet.
  const canReset = useActiveContainer() !== null;

  return (
    <header
      className="flex items-center justify-between gap-4 px-5 py-2.5"
      style={{
        borderBottom: "1px solid var(--color-border)",
        backgroundColor: "var(--color-bg-secondary)",
      }}
    >
      <div className="flex items-center gap-4">
        <h1
          className="text-lg font-extrabold tracking-tight"
          style={{ color: "var(--color-accent)" }}
        >
          CSS-Tools
        </h1>

        <ModeSwitch />

        <div
          className="h-6 w-px"
          style={{ backgroundColor: "var(--color-border)" }}
        />

        <PresetMenu />
      </div>

      <div className="flex items-center gap-2">
        <button
          data-testid="undo-btn"
          onClick={() => undo()}
          disabled={!canUndo}
          aria-label="Undo"
          className="flex h-8 w-8 items-center justify-center rounded-md text-base transition-colors disabled:opacity-40"
          style={{
            backgroundColor: "var(--color-bg-tertiary)",
            color: "var(--color-text-secondary)",
            cursor: canUndo ? "pointer" : "not-allowed",
          }}
        >
          ↶
        </button>
        <button
          data-testid="redo-btn"
          onClick={() => redo()}
          disabled={!canRedo}
          aria-label="Redo"
          className="flex h-8 w-8 items-center justify-center rounded-md text-base transition-colors disabled:opacity-40"
          style={{
            backgroundColor: "var(--color-bg-tertiary)",
            color: "var(--color-text-secondary)",
            cursor: canRedo ? "pointer" : "not-allowed",
          }}
        >
          ↷
        </button>

        <div
          className="mx-1 h-6 w-px"
          style={{ backgroundColor: "var(--color-border)" }}
        />

        <button
          data-testid="reset-btn"
          onClick={() => reset()}
          disabled={!canReset}
          className="rounded-md px-3 py-1.5 text-xs font-medium transition-colors disabled:opacity-40"
          style={{
            backgroundColor: "var(--color-bg-tertiary)",
            color: "var(--color-danger)",
            cursor: canReset ? "pointer" : "not-allowed",
          }}
        >
          Reset
        </button>

        <button
          data-testid="theme-toggle"
          onClick={toggle}
          aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
          className="flex h-8 w-8 items-center justify-center rounded-md text-base transition-colors"
          style={{
            backgroundColor: "var(--color-bg-tertiary)",
            color: "var(--color-text-secondary)",
          }}
        >
          {isDark ? "☀" : "🌙"}
        </button>
      </div>
    </header>
  );
}
