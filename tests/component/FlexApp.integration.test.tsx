import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import App from "../../src/App";
import { useGridStore } from "../../src/store/gridStore";
import { useFlexStore } from "../../src/store/flexStore";
import { useModeStore } from "../../src/store/modeStore";

beforeEach(() => {
  act(() => {
    localStorage.clear();
    useModeStore.getState().setMode("grid");
    useGridStore.getState().reset();
    useFlexStore.getState().reset();
  });
  useGridStore.temporal.getState().clear();
  useFlexStore.temporal.getState().clear();
});

describe("App — Grid/Flex mode (UI only)", () => {
  it("switching to Flex shows the flex canvas instead of the grid", async () => {
    render(<App />);
    expect(screen.getByTestId("grid-container")).toBeInTheDocument();

    await userEvent.click(screen.getByTestId("mode-flex"));

    expect(screen.getByTestId("flex-container")).toBeInTheDocument();
    expect(screen.queryByTestId("grid-container")).not.toBeInTheDocument();
  });

  it("flex sidebar changes update both the canvas and the code panel", async () => {
    render(<App />);
    await userEvent.click(screen.getByTestId("mode-flex"));

    await userEvent.selectOptions(
      screen.getByTestId("flex-direction-select"),
      "column",
    );
    await userEvent.click(screen.getByTestId("flex-add-item-btn"));

    const container = screen.getByTestId("flex-container") as HTMLElement;
    expect(container.style.flexDirection).toBe("column");
    expect(screen.getAllByTestId("flex-item")).toHaveLength(4);
    const code = screen.getByTestId("code-output").textContent ?? "";
    expect(code).toContain("flex-direction: column;");
    expect(code).toContain(".item-4");
  });

  it("switching modes keeps each layout", async () => {
    render(<App />);
    await userEvent.click(screen.getByTestId("mode-flex"));
    await userEvent.selectOptions(
      screen.getByTestId("flex-direction-select"),
      "column",
    );
    await userEvent.click(screen.getByTestId("flex-add-item-btn"));

    await userEvent.click(screen.getByTestId("mode-grid"));
    const grid = screen.getByTestId("grid-container") as HTMLElement;
    expect(grid.style.gridTemplateColumns).toBe("1fr 1fr 1fr");
    expect(screen.queryByTestId("flex-container")).not.toBeInTheDocument();

    await userEvent.click(screen.getByTestId("mode-flex"));
    const container = screen.getByTestId("flex-container") as HTMLElement;
    expect(container.style.flexDirection).toBe("column");
    expect(screen.getAllByTestId("flex-item")).toHaveLength(4);
  });
});
