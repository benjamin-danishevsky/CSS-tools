import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";

async function loadModeStore() {
  vi.resetModules();
  return import("../../src/store/modeStore");
}

describe("modeStore", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('falls back to "grid" when reading storage throws', async () => {
    vi.spyOn(Storage.prototype, "getItem").mockImplementation(() => {
      throw new Error("blocked");
    });
    const { useModeStore } = await loadModeStore();
    expect(useModeStore.getState().mode).toBe("grid");
  });

  it("still switches mode when writing storage throws", async () => {
    const { useModeStore } = await loadModeStore();
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("quota");
    });
    expect(() => useModeStore.getState().setMode("flex")).not.toThrow();
    expect(useModeStore.getState().mode).toBe("flex");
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
