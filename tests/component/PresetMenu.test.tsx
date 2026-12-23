import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import PresetMenu from "../../src/components/Toolbar/PresetMenu";
import { useGridStore } from "../../src/store/gridStore";

const ALL_PRESETS = [
  "Holy Grail",
  "App Shell",
  "Dashboard",
  "Blog / Article",
  "Split Screen",
  "Hero Landing",
  "Pricing Table",
  "Kanban Board",
  "Gallery",
];

describe("PresetMenu", () => {
  it("renders a trigger button that is a menu with aria attributes", () => {
    render(<PresetMenu />);
    const trigger = screen.getByRole("button", { name: "Presets" });
    expect(trigger).toHaveAttribute("aria-haspopup", "menu");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("keeps the menu closed by default", () => {
    render(<PresetMenu />);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
    expect(screen.queryByRole("menuitem")).not.toBeInTheDocument();
  });

  it("opens the menu with every preset when the trigger is clicked", async () => {
    render(<PresetMenu />);
    await userEvent.click(screen.getByRole("button", { name: "Presets" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    ALL_PRESETS.forEach((name) => {
      expect(screen.getByRole("menuitem", { name })).toBeInTheDocument();
    });
  });

  it("marks the trigger expanded when open", async () => {
    render(<PresetMenu />);
    await userEvent.click(screen.getByRole("button", { name: "Presets" }));
    expect(screen.getByRole("button", { name: "Presets" })).toHaveAttribute(
      "aria-expanded",
      "true",
    );
  });

  it("loads a preset and closes the menu when an item is clicked", async () => {
    render(<PresetMenu />);
    await userEvent.click(screen.getByRole("button", { name: "Presets" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "App Shell" }));

    // Store reflects the app-shell preset (2 columns).
    expect(useGridStore.getState().columns).toHaveLength(2);
    // Menu closed.
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("closes the menu on Escape", async () => {
    render(<PresetMenu />);
    await userEvent.click(screen.getByRole("button", { name: "Presets" }));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await userEvent.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });
});
