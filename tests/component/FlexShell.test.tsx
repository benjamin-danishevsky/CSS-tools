import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import Toolbar from "../../src/components/Toolbar/Toolbar";
import CodePanel from "../../src/components/CodePanel/CodePanel";
import { useModeStore } from "../../src/store/modeStore";
import { useFlexPage, useGridPage } from "../../src/store/pages";
import { flexRoot, gridRoot } from "../fixtures/pages";

function enterFlexMode() {
  act(() => {
    useModeStore.getState().setMode("flex");
  });
}

const flexLabels = () => flexRoot().items.map((i) => i.label);

describe("Toolbar in flex mode", () => {
  beforeEach(enterFlexMode);

  it("lists the flex presets instead of the grid presets", async () => {
    render(<Toolbar />);
    await userEvent.click(screen.getByRole("button", { name: "Presets" }));
    expect(screen.getAllByRole("menuitem").map((el) => el.textContent)).toEqual(
      ["Navbar", "Centered", "Card Wrap", "Sidebar + Main", "Equal Columns"],
    );
    expect(
      screen.queryByRole("menuitem", { name: "Holy Grail" }),
    ).not.toBeInTheDocument();
  });

  it("loads a flex preset into the flex store and closes the menu", async () => {
    render(<Toolbar />);
    await userEvent.click(screen.getByRole("button", { name: "Presets" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Navbar" }));
    expect(flexLabels()).toEqual(["Logo", "Links", "Sign in"]);
    expect(gridRoot().items).toHaveLength(0);
    expect(screen.queryByRole("menu")).not.toBeInTheDocument();
  });

  it("undoes and redoes flex changes without touching the grid", async () => {
    render(<Toolbar />);
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
    expect(screen.getByRole("button", { name: "Redo" })).toBeDisabled();

    act(() => {
      useFlexPage.getState().addItem();
    });
    expect(screen.getByRole("button", { name: "Undo" })).toBeEnabled();

    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(flexRoot().items).toHaveLength(3);
    expect(useGridPage.temporal.getState().pastStates).toHaveLength(0);
    expect(useGridPage.temporal.getState().futureStates).toHaveLength(0);

    await userEvent.click(screen.getByRole("button", { name: "Redo" }));
    expect(flexRoot().items).toHaveLength(4);
  });

  it("ignores grid history", () => {
    act(() => {
      useGridPage.getState().addColumn();
    });
    render(<Toolbar />);
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
  });

  it("resets the flex layout only", async () => {
    act(() => {
      useGridPage.getState().addItem();
      useFlexPage.getState().addItem();
    });
    render(<Toolbar />);
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(flexRoot().items).toHaveLength(3);
    expect(gridRoot().items).toHaveLength(1);
  });
});

describe("Toolbar in grid mode", () => {
  it("leaves the flex layout alone on reset and ignores flex history", async () => {
    act(() => {
      useFlexPage.getState().addItem();
    });
    render(<Toolbar />);
    expect(screen.getByRole("button", { name: "Undo" })).toBeDisabled();
    await userEvent.click(screen.getByRole("button", { name: "Reset" }));
    expect(flexRoot().items).toHaveLength(4);
  });
});

describe("CodePanel in flex mode", () => {
  let writeText: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    enterFlexMode();
    writeText = vi.fn().mockResolvedValue(undefined);
  });

  // userEvent.setup() installs its own clipboard stub, so mock after it.
  function renderPanel() {
    const user = userEvent.setup();
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      configurable: true,
    });
    render(<CodePanel />);
    return user;
  }

  it("shows flex CSS and follows the flex store", () => {
    renderPanel();
    const output = screen.getByTestId("code-output");
    expect(output.textContent).toContain("display: flex;");
    expect(output.textContent).not.toContain("display: grid;");
    act(() => {
      useFlexPage.getState().setContainer("direction", "column");
    });
    expect(output.textContent).toContain("flex-direction: column;");
  });

  it("switches output when the mode changes", () => {
    renderPanel();
    act(() => {
      useModeStore.getState().setMode("grid");
    });
    expect(screen.getByTestId("code-output").textContent).toContain(
      "display: grid;",
    );
  });

  it("shows and copies flex HTML", async () => {
    act(() => {
      useFlexPage.getState().loadPreset("flex-navbar");
    });
    const user = renderPanel();
    await user.click(screen.getByRole("tab", { name: "html" }));
    expect(screen.getByTestId("code-output").textContent).toContain("Sign in");
    await user.click(screen.getByRole("button", { name: "Copy HTML" }));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Sign in"));
  });

  it("copies the flex CSS", async () => {
    const user = renderPanel();
    await user.click(screen.getByRole("button", { name: "Copy CSS" }));
    expect(writeText.mock.calls[0][0]).toMatch(
      /^\.container \{\n {2}display: flex;/,
    );
  });

  it("explains the flex layout", async () => {
    const user = renderPanel();
    await user.click(screen.getByRole("tab", { name: "explain" }));
    expect(screen.getByTestId("code-output").textContent).toContain(
      "Items flow in a row, left to right.",
    );
  });
});
