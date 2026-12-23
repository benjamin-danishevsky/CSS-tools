import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import App from "../../src/App";
import { useGridStore } from "../../src/store/gridStore";
import { useFlexStore } from "../../src/store/flexStore";
import { useModeStore } from "../../src/store/modeStore";

vi.mock("../../src/lib/flexCssGenerator", () => ({
  generateFlexCSS: () => {
    throw new Error("boom");
  },
}));

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  act(() => {
    localStorage.clear();
    useGridStore.getState().reset();
    useFlexStore.getState().reset();
    useModeStore.getState().setMode("flex");
  });
  useGridStore.temporal.getState().clear();
  useFlexStore.temporal.getState().clear();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("App — error boundaries", () => {
  it("a crash in the code panel shows a fallback and keeps the canvas working", () => {
    render(<App />);
    const fallback = screen.getByTestId("error-fallback");
    expect(fallback).toHaveTextContent("Something went wrong in the code panel.");
    expect(screen.getByTestId("flex-container")).toBeInTheDocument();
  });
});
