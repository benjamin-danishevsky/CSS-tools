import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import App from "../../src/App";
import { useGridStore } from "../../src/store/gridStore";
import { useFlexStore } from "../../src/store/flexStore";
import { useModeStore } from "../../src/store/modeStore";

vi.mock("../../src/components/FlexCanvas", () => ({
  default: () => {
    throw new Error("flex canvas crashed");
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

describe("App — canvas error boundary across mode switches", () => {
  it("a crashed flex canvas does not keep the grid canvas hidden", async () => {
    render(<App />);
    expect(screen.getByTestId("error-fallback")).toHaveTextContent(
      "Something went wrong in the canvas.",
    );

    await userEvent.click(screen.getByTestId("mode-grid"));

    expect(screen.getByTestId("grid-container")).toBeInTheDocument();
    expect(screen.queryByTestId("error-fallback")).not.toBeInTheDocument();
  });
});
