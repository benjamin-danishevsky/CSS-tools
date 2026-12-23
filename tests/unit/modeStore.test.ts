import { describe, it, expect, beforeEach, vi } from "vitest";

async function loadModeStore() {
  vi.resetModules();
  return import("../../src/store/modeStore");
}

describe("modeStore", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it('defaults to "grid" when nothing is stored', async () => {
    const { useModeStore } = await loadModeStore();
    expect(useModeStore.getState().mode).toBe("grid");
  });

  it('restores "flex" from localStorage', async () => {
    localStorage.setItem("css-tools-mode", "flex");
    const { useModeStore } = await loadModeStore();
    expect(useModeStore.getState().mode).toBe("flex");
  });

  it("ignores an invalid stored value", async () => {
    localStorage.setItem("css-tools-mode", "banana");
    const { useModeStore } = await loadModeStore();
    expect(useModeStore.getState().mode).toBe("grid");
  });

  it("setMode persists the mode to localStorage", async () => {
    const { useModeStore, MODE_STORAGE_KEY } = await loadModeStore();
    useModeStore.getState().setMode("flex");
    expect(useModeStore.getState().mode).toBe("flex");
    expect(MODE_STORAGE_KEY).toBe("css-tools-mode");
    expect(localStorage.getItem("css-tools-mode")).toBe("flex");
  });
});
