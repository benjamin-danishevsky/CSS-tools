import { create } from "zustand";

export type EditorMode = "grid" | "flex";

export const MODE_STORAGE_KEY = "css-tools-mode";

interface ModeStore {
  mode: EditorMode;
  setMode: (mode: EditorMode) => void;
}

function readStoredMode(): EditorMode {
  try {
    const stored = localStorage.getItem(MODE_STORAGE_KEY);
    return stored === "flex" ? "flex" : "grid";
  } catch {
    return "grid";
  }
}

// Plain zustand (no temporal): switching editors is never an undo step.
export const useModeStore = create<ModeStore>()((set) => ({
  mode: readStoredMode(),
  setMode: (mode) => {
    try {
      localStorage.setItem(MODE_STORAGE_KEY, mode);
    } catch {
      // Storage unavailable — keep the in-memory mode only.
    }
    set({ mode });
  },
}));
