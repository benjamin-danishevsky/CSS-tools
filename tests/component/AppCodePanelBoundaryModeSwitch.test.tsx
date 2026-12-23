import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import App from "../../src/App";
import { useGridStore } from "../../src/store/gridStore";
import { useFlexStore } from "../../src/store/flexStore";
import { useModeStore } from "../../src/store/modeStore";

vi.mock("../../src/lib/flexCssGenerator", () => ({
  generateFlexCSS: () => {
    throw new Error("flex code panel crashed");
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

describe("App — code panel error boundary across mode switches", () => {
  it("a crashed flex code panel does not keep the grid output hidden", async () => {
    render(<App />);
    expect(screen.getByTestId("error-fallback")).toHaveTextContent(
      "Something went wrong in the code panel.",
    );

    await userEvent.click(screen.getByTestId("mode-grid"));

    expect(screen.getByTestId("code-output")).toHaveTextContent(
      "display: grid;",
    );
    expect(screen.queryByTestId("error-fallback")).not.toBeInTheDocument();
  });
});
