import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import ModeSwitch from "../../src/components/Toolbar/ModeSwitch";
import Toolbar from "../../src/components/Toolbar/Toolbar";
import { useModeStore } from "../../src/store/modeStore";

describe("ModeSwitch", () => {
  it("is a group labelled Editor mode with grid pressed by default", () => {
    render(<ModeSwitch />);
    expect(
      screen.getByRole("group", { name: "Editor mode" }),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Grid" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Flexbox" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
  });

  it("switches to flex mode and back", async () => {
    render(<ModeSwitch />);
    await userEvent.click(screen.getByRole("button", { name: "Flexbox" }));
    expect(useModeStore.getState().mode).toBe("flex");
    expect(screen.getByRole("button", { name: "Flexbox" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(screen.getByRole("button", { name: "Grid" })).toHaveAttribute(
      "aria-pressed",
      "false",
    );
    await userEvent.click(screen.getByRole("button", { name: "Grid" }));
    expect(useModeStore.getState().mode).toBe("grid");
  });

  it("is rendered in the toolbar right after the title", () => {
    render(<Toolbar />);
    expect(
      screen.getByRole("heading", { name: "CSS-Tools" }).nextElementSibling,
    ).toBe(screen.getByRole("group", { name: "Editor mode" }));
  });
});

describe("ModeSwitch hover states", () => {
  it("highlights the unpressed segment on hover", () => {
    render(<ModeSwitch />);
    const flex = screen.getByRole("button", { name: "Flexbox" });
    expect(flex).toHaveClass("hover:bg-[var(--color-border)]");
    expect(flex.style.backgroundColor).toBe("");
    const grid = screen.getByRole("button", { name: "Grid" });
    expect(grid).toHaveClass("bg-[var(--color-bg)]", "hover:brightness-95");
    expect(grid.style.backgroundColor).toBe("");
  });
});
