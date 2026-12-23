import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import ModeSwitch from "../../src/components/Toolbar/ModeSwitch";
import Toolbar from "../../src/components/Toolbar/Toolbar";
import { useModeStore } from "../../src/store/modeStore";

beforeEach(() => {
  act(() => {
    useModeStore.getState().setMode("grid");
  });
  localStorage.clear();
});

describe("ModeSwitch", () => {
  it("is a group labelled Editor mode with grid pressed by default", () => {
    render(<ModeSwitch />);
    expect(
      screen.getByRole("group", { name: "Editor mode" }),
    ).toBeInTheDocument();
    expect(screen.getByTestId("mode-grid")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByTestId("mode-flex")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("switches to flex mode and back", async () => {
    render(<ModeSwitch />);
    await userEvent.click(screen.getByTestId("mode-flex"));
    expect(useModeStore.getState().mode).toBe("flex");
    expect(screen.getByTestId("mode-flex")).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByTestId("mode-grid")).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await userEvent.click(screen.getByTestId("mode-grid"));
    expect(useModeStore.getState().mode).toBe("grid");
  });

  it("is rendered in the toolbar right after the title", () => {
    render(<Toolbar />);
    expect(screen.getByText("CSS-Tools").nextElementSibling).toBe(
      screen.getByRole("group", { name: "Editor mode" }),
    );
  });
});

describe("ModeSwitch hover states", () => {
  it("highlights the unpressed segment on hover", () => {
    render(<ModeSwitch />);
    const flex = screen.getByTestId("mode-flex");
    expect(flex).toHaveClass("hover:bg-[var(--color-border)]");
    expect(flex.style.backgroundColor).toBe("");
    const grid = screen.getByTestId("mode-grid");
    expect(grid).toHaveClass("bg-[var(--color-bg)]", "hover:brightness-95");
    expect(grid.style.backgroundColor).toBe("");
  });
});
