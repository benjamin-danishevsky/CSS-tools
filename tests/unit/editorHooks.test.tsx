import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { act, renderHook } from "@testing-library/react";
import {
  useActiveContainer,
  useActivePageStore,
  useEditor,
  useFlexContainer,
  useGridContainer,
  useRoot,
} from "../../src/store/editor";
import { pageStoreFor, useFlexPage, useGridPage } from "../../src/store/pages";
import { useModeStore } from "../../src/store/modeStore";

function resetPages() {
  for (const store of [useGridPage, useFlexPage]) {
    store.getState().exitItem();
    store.getState().reset();
    store.temporal.getState().clear();
  }
}

beforeEach(() => {
  resetPages();
  useModeStore.getState().setMode("grid");
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("page instances", () => {
  it("pageStoreFor picks the grid and flex pages", () => {
    expect(pageStoreFor("grid")).toBe(useGridPage);
    expect(pageStoreFor("flex")).toBe(useFlexPage);
    expect(useGridPage.getState().root.kind).toBe("grid");
    expect(useFlexPage.getState().root.kind).toBe("flex");
  });
});

describe("editor hooks", () => {
  it("useEditor follows the mode switch", () => {
    const { result } = renderHook(() => useEditor((s) => s.root.kind));
    expect(result.current).toBe("grid");
    act(() => useModeStore.getState().setMode("flex"));
    expect(result.current).toBe("flex");
  });

  it("useActivePageStore returns the store for the mode", () => {
    const { result } = renderHook(() => useActivePageStore());
    expect(result.current).toBe(useGridPage);
    act(() => useModeStore.getState().setMode("flex"));
    expect(result.current).toBe(useFlexPage);
  });

  it("useActiveContainer returns null when editing an item without inner", () => {
    useGridPage.getState().loadPreset("holy-grail");
    const headerId = useGridPage.getState().root.items[0].id;
    const { result } = renderHook(() => useActiveContainer());
    expect(result.current).toBe(useGridPage.getState().root);
    act(() => useGridPage.getState().enterItem(headerId));
    expect(result.current).toBeNull();
    act(() => useGridPage.getState().makeContainer(headerId, "flex"));
    expect(result.current?.kind).toBe("flex");
  });

  it("useRoot returns the page root even when drilled in", () => {
    useGridPage.getState().loadPreset("holy-grail");
    const headerId = useGridPage.getState().root.items[0].id;
    useGridPage.getState().enterItem(headerId);
    const { result } = renderHook(() => useRoot());
    expect(result.current).toBe(useGridPage.getState().root);
  });

  it("useGridContainer / useFlexContainer select from the matching container", () => {
    const grid = renderHook(() => useGridContainer((c) => c.columns.length));
    expect(grid.result.current).toBe(3);
    // Components using it unmount before the mode switches.
    grid.unmount();
    act(() => useModeStore.getState().setMode("flex"));
    const flex = renderHook(() => useFlexContainer((c) => c.direction));
    expect(flex.result.current).toBe("row");
  });

  it("useGridContainer throws when the active container is flex", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    useModeStore.getState().setMode("flex");
    expect(() =>
      renderHook(() => useGridContainer((c) => c.columns)),
    ).toThrow();
  });

  it("useFlexContainer throws when the active container is grid", () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(() =>
      renderHook(() => useFlexContainer((c) => c.direction)),
    ).toThrow();
  });
});
