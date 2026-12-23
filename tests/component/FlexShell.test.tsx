import { describe, it, expect, beforeEach, vi } from "vitest";
import { render, screen, act } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import Toolbar from "../../src/components/Toolbar/Toolbar";
import CodePanel from "../../src/components/CodePanel/CodePanel";
import { useFlexStore } from "../../src/store/flexStore";
import { useGridStore } from "../../src/store/gridStore";
import { useModeStore } from "../../src/store/modeStore";

beforeEach(() => {
  act(() => {
    useGridStore.getState().reset();
    useFlexStore.getState().reset();
  });
  useGridStore.temporal.getState().clear();
  useFlexStore.temporal.getState().clear();
  act(() => {
    useModeStore.getState().setMode("grid");
  });
  localStorage.clear();
});

function enterFlexMode() {
  act(() => {
    useModeStore.getState().setMode("flex");
  });
}

const flexLabels = () => useFlexStore.getState().items.map((i) => i.label);

describe("Toolbar in flex mode", () => {
  beforeEach(enterFlexMode);

  it("lists the flex presets instead of the grid presets", async () => {
    render(<Toolbar />);
    await userEvent.click(screen.getByTestId("presets-btn"));
    expect(screen.getAllByRole("menuitem").map((el) => el.textContent)).toEqual(
      ["Navbar", "Centered", "Card Wrap", "Sidebar + Main", "Equal Columns"],
    );
    for (const key of [
      "flex-navbar",
      "flex-centered",
      "flex-card-wrap",
      "flex-sidebar",
      "flex-equal-columns",
    ]) {
      expect(screen.getByTestId(`preset-${key}`)).toBeInTheDocument();
    }
    expect(screen.queryByTestId("preset-holy-grail")).not.toBeInTheDocument();
  });

  it("loads a flex preset into the flex store and closes the menu", async () => {
    render(<Toolbar />);
    await userEvent.click(screen.getByTestId("presets-btn"));
    await userEvent.click(screen.getByTestId("preset-flex-navbar"));
    expect(flexLabels()).toEqual(["Logo", "Links", "Sign in"]);
    expect(useGridStore.getState().items).toHaveLength(0);
    expect(screen.queryByTestId("presets-menu")).not.toBeInTheDocument();
  });

  it("undoes and redoes flex changes without touching the grid", async () => {
    render(<Toolbar />);
    expect(screen.getByTestId("undo-btn")).toBeDisabled();
    expect(screen.getByTestId("redo-btn")).toBeDisabled();

    act(() => {
      useFlexStore.getState().addItem();
    });
    expect(screen.getByTestId("undo-btn")).toBeEnabled();

    await userEvent.click(screen.getByTestId("undo-btn"));
    expect(useFlexStore.getState().items).toHaveLength(3);
    expect(useGridStore.temporal.getState().pastStates).toHaveLength(0);
    expect(useGridStore.temporal.getState().futureStates).toHaveLength(0);

    await userEvent.click(screen.getByTestId("redo-btn"));
    expect(useFlexStore.getState().items).toHaveLength(4);
  });

  it("ignores grid history", () => {
    act(() => {
      useGridStore.getState().addColumn();
    });
    render(<Toolbar />);
    expect(screen.getByTestId("undo-btn")).toBeDisabled();
  });

  it("resets the flex layout only", async () => {
    act(() => {
      useGridStore.getState().addItem();
      useFlexStore.getState().addItem();
    });
    render(<Toolbar />);
    await userEvent.click(screen.getByTestId("reset-btn"));
    expect(useFlexStore.getState().items).toHaveLength(3);
    expect(useGridStore.getState().items).toHaveLength(1);
  });
});

describe("Toolbar in grid mode", () => {
  it("leaves the flex layout alone on reset and ignores flex history", async () => {
    act(() => {
      useFlexStore.getState().addItem();
    });
    render(<Toolbar />);
    expect(screen.getByTestId("undo-btn")).toBeDisabled();
    await userEvent.click(screen.getByTestId("reset-btn"));
    expect(useFlexStore.getState().items).toHaveLength(4);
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
      useFlexStore.getState().setContainer("direction", "column");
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
      useFlexStore.getState().loadPreset("flex-navbar");
    });
    const user = renderPanel();
    await user.click(screen.getByTestId("tab-html"));
    expect(screen.getByTestId("code-output").textContent).toContain("Sign in");
    await user.click(screen.getByTestId("copy-btn"));
    expect(writeText).toHaveBeenCalledWith(expect.stringContaining("Sign in"));
  });

  it("copies the flex CSS", async () => {
    const user = renderPanel();
    await user.click(screen.getByTestId("copy-btn"));
    expect(writeText.mock.calls[0][0]).toMatch(
      /^\.container \{\n {2}display: flex;/,
    );
  });

  it("explains the flex layout", async () => {
    const user = renderPanel();
    await user.click(screen.getByTestId("tab-explain"));
    expect(screen.getByTestId("code-output").textContent).toContain(
      "Items flow in a row, left to right.",
    );
  });
});
