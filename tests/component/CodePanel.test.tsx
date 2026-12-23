import { describe, it, expect, beforeEach, vi } from "vitest";
import { Profiler } from "react";
import { render, screen, act } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import CodePanel from "../../src/components/CodePanel/CodePanel";
import { useGridStore } from "../../src/store/gridStore";
import { useFlexStore } from "../../src/store/flexStore";
import { useModeStore } from "../../src/store/modeStore";

let writeText: ReturnType<typeof vi.fn>;

beforeEach(() => {
  writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, "clipboard", {
    value: { writeText },
    configurable: true,
  });
});

describe("CodePanel", () => {
  it("renders the generated CSS", () => {
    render(<CodePanel />);
    const output = screen.getByTestId("code-output");
    expect(output.textContent).toContain("display: grid;");
    expect(output.textContent).toContain("grid-template-columns: 1fr 1fr 1fr;");
  });

  it("updates the CSS live when the store changes", () => {
    render(<CodePanel />);
    const output = screen.getByTestId("code-output");
    expect(output.textContent).toContain("grid-template-columns: 1fr 1fr 1fr;");

    act(() => {
      useGridStore.getState().addColumn();
    });

    expect(output.textContent).toContain(
      "grid-template-columns: 1fr 1fr 1fr 1fr;",
    );
  });

  it("applies syntax highlighting tokens", () => {
    render(<CodePanel />);
    for (const [text, token] of [
      [".container", "selector"],
      ["display", "property"],
      ["grid", "value"],
    ]) {
      expect(screen.getByText(text).style.color).toBe(
        `var(--color-syntax-${token})`,
      );
    }
  });

  it("uses a monospace font for the code output", () => {
    render(<CodePanel />);
    const output = screen.getByTestId("code-output") as HTMLElement;
    expect(output.style.fontFamily).toMatch(/mono/i);
  });

  it("renders a copy button", () => {
    render(<CodePanel />);
    expect(
      screen.getByRole("button", { name: "Copy CSS" }),
    ).toBeInTheDocument();
  });

  it("copies the CSS to the clipboard when copy is clicked", async () => {
    render(<CodePanel />);
    await userEvent.click(screen.getByRole("button", { name: "Copy CSS" }));
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining("display: grid;"),
    );
  });

  it("shows Copied! feedback after copying", async () => {
    render(<CodePanel />);
    await userEvent.click(screen.getByRole("button", { name: "Copy CSS" }));
    expect(
      await screen.findByRole("button", { name: "Copied!" }),
    ).toBeInTheDocument();
  });

  it("defaults to the CSS tab", () => {
    render(<CodePanel />);
    const output = screen.getByTestId("code-output");
    expect(output.textContent).toContain("display: grid;");
    expect(output.textContent).not.toContain('<div class="container">');
  });

  it("switches to the HTML tab and shows HTML output", async () => {
    useGridStore.getState().addItem();
    render(<CodePanel />);
    await userEvent.click(screen.getByRole("tab", { name: "html" }));
    const output = screen.getByTestId("code-output");
    expect(output.textContent).toContain('<div class="container">');
    expect(output.textContent).toContain('<div class="item-1">Item 1</div>');
  });

  it("copies the HTML when on the HTML tab", async () => {
    useGridStore.getState().addItem();
    render(<CodePanel />);
    await userEvent.click(screen.getByRole("tab", { name: "html" }));
    await userEvent.click(screen.getByRole("button", { name: "Copy HTML" }));
    expect(writeText).toHaveBeenCalledWith(
      expect.stringContaining('<div class="container">'),
    );
  });

  it("switches to the Explain tab and shows plain-English sentences", async () => {
    render(<CodePanel />);
    await userEvent.click(screen.getByRole("tab", { name: "explain" }));
    const output = screen.getByTestId("code-output");
    expect(output.textContent?.toLowerCase()).toContain("columns");
    // Prose, not code:
    expect(output.textContent).not.toContain("display: grid;");
  });

  it("updates the explanation live when the store changes", async () => {
    render(<CodePanel />);
    await userEvent.click(screen.getByRole("tab", { name: "explain" }));
    const output = screen.getByTestId("code-output");
    expect(output.textContent).toContain("3 equal columns");

    act(() => {
      useGridStore.getState().addColumn();
    });

    expect(output.textContent).toContain("4 equal columns");
  });

  it("hides the copy button on the Explain tab", async () => {
    render(<CodePanel />);
    expect(
      screen.getByRole("button", { name: "Copy CSS" }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole("tab", { name: "explain" }));
    expect(
      screen.queryByRole("button", { name: /^(Copy|Copied)/ }),
    ).not.toBeInTheDocument();
  });
});

describe("CodePanel — render scope", () => {
  // Counts CodePanel commits after the first mount.
  function renderCounted() {
    const onRender = vi.fn();
    render(
      <Profiler id="code-panel" onRender={onRender}>
        <CodePanel />
      </Profiler>,
    );
    onRender.mockClear();
    return onRender;
  }

  it("does not re-render when a grid item is selected", () => {
    useGridStore.getState().addItem();
    const id = useGridStore.getState().items[0].id;
    const onRender = renderCounted();

    act(() => {
      useGridStore.getState().selectItem(id);
    });
    act(() => {
      useGridStore.getState().selectItem(null);
    });

    expect(onRender).not.toHaveBeenCalled();
  });

  it("does not re-render when the flex store changes in grid mode", () => {
    const onRender = renderCounted();

    act(() => {
      useFlexStore.getState().addItem();
    });
    act(() => {
      useFlexStore.getState().setGap({ row: 40 });
    });

    expect(onRender).not.toHaveBeenCalled();
  });

  it("does not re-render when the grid store changes in flex mode", () => {
    useModeStore.getState().setMode("flex");
    const onRender = renderCounted();

    act(() => {
      useGridStore.getState().addColumn();
    });

    expect(onRender).not.toHaveBeenCalled();
  });

  it("still re-renders with new CSS when the grid layout changes", () => {
    const onRender = renderCounted();

    act(() => {
      useGridStore.getState().addColumn();
    });

    expect(onRender).toHaveBeenCalled();
    expect(screen.getByTestId("code-output").textContent).toContain(
      "grid-template-columns: 1fr 1fr 1fr 1fr;",
    );
  });

  it("shows flex CSS in flex mode and follows flex changes", () => {
    useModeStore.getState().setMode("flex");
    render(<CodePanel />);
    const output = screen.getByTestId("code-output");
    expect(output.textContent).toContain("display: flex;");

    act(() => {
      useFlexStore.getState().setGap({ row: 40, column: 40 });
    });

    expect(output.textContent).toContain("gap: 40px;");
  });
});
