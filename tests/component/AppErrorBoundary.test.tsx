import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import App from "../../src/App";
import { useModeStore } from "../../src/store/modeStore";

vi.mock("../../src/lib/flexCssGenerator", () => ({
  generateFlexCSS: () => {
    throw new Error("boom");
  },
}));

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  localStorage.clear();
  act(() => useModeStore.getState().setMode("flex"));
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
