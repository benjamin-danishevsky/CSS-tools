import { useStore } from "zustand";
import { useFlexStore } from "../../store/flexStore";
import { useGridStore } from "../../store/gridStore";
import { useModeStore } from "../../store/modeStore";
import { useTheme } from "../../lib/useTheme";
import ModeSwitch from "./ModeSwitch";
import PresetMenu from "./PresetMenu";

export default function Toolbar() {
  const isFlex = useModeStore((s) => s.mode === "flex");

  // Both stores are subscribed unconditionally (rules of hooks), then the
  // active mode's actions and history flags are picked.
  const grid = {
    reset: useGridStore((s) => s.reset),
    undo: useGridStore((s) => s.undo),
    redo: useGridStore((s) => s.redo),
    canUndo: useStore(useGridStore.temporal, (s) => s.pastStates.length > 0),
    canRedo: useStore(useGridStore.temporal, (s) => s.futureStates.length > 0),
  };
  const flex = {
    reset: useFlexStore((s) => s.reset),
    undo: useFlexStore((s) => s.undo),
    redo: useFlexStore((s) => s.redo),
    canUndo: useStore(useFlexStore.temporal, (s) => s.pastStates.length > 0),
    canRedo: useStore(useFlexStore.temporal, (s) => s.futureStates.length > 0),
  };
  const { reset, undo, redo, canUndo, canRedo } = isFlex ? flex : grid;
  const { isDark, toggle } = useTheme();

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
          className="rounded-md px-3 py-1.5 text-xs font-medium transition-colors"
          style={{
            backgroundColor: "var(--color-bg-tertiary)",
            color: "var(--color-danger)",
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
