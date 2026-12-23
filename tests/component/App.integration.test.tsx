import { describe, it, expect, beforeEach } from "vitest";
import { render, screen, within, fireEvent } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import App from "../../src/App";

beforeEach(() => {
  document.documentElement.classList.remove("dark");
});

describe("App — full build flow (UI only)", () => {
  it("builds a complete layout from the UI, kept in sync across panels", async () => {
    render(<App />);

    // Start: default 3x3, no items.
    const codeOutput = screen.getByTestId("code-output");
    const gridContainer = screen.getByTestId("grid-container") as HTMLElement;
    expect(codeOutput.textContent).toContain(
      "grid-template-columns: 1fr 1fr 1fr;",
    );
    expect(gridContainer.style.gridTemplateColumns).toBe("1fr 1fr 1fr");

    // 1. Change the first column to 200px via the sidebar.
    const firstValue = screen.getByRole("spinbutton", {
      name: "Column 1 size",
    });
    fireEvent.change(firstValue, { target: { value: "200" } });
    const firstUnit = screen.getByRole("combobox", { name: "Column 1 unit" });
    await userEvent.selectOptions(firstUnit, "px");

    // Canvas AND code panel both reflect the change (single source of truth).
    expect(gridContainer.style.gridTemplateColumns).toBe("200px 1fr 1fr");
    expect(codeOutput.textContent).toContain(
      "grid-template-columns: 200px 1fr 1fr;",
    );

    // 2. Add an item. ("Item 1" appears in both the canvas and the sidebar
    // list — scope the assertion to the canvas.)
    await userEvent.click(screen.getByRole("button", { name: "+ Add Item" }));
    expect(within(gridContainer).getByText("Item 1")).toBeInTheDocument();
    expect(codeOutput.textContent).toContain(".item-1");

    // 3. Position it to span two columns via the item editor.
    await userEvent.click(
      within(screen.getByRole("list")).getByRole("button", { name: "Item 1" }),
    );
    fireEvent.change(screen.getByRole("spinbutton", { name: "col end" }), {
      target: { value: "3" },
    });
    expect(codeOutput.textContent).toContain("grid-column: 1 / 3;");

    // 4. Adjust the gap.
    fireEvent.change(screen.getByRole("spinbutton", { name: "Row" }), {
      target: { value: "20" },
    });
    fireEvent.change(screen.getByRole("spinbutton", { name: "Column" }), {
      target: { value: "20" },
    });
    expect(codeOutput.textContent).toContain("gap: 20px;");
    expect(gridContainer.style.gap).toBe("20px");
  });

  it("stays in sync when a preset is loaded from the toolbar", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Presets" }));
    await userEvent.click(screen.getByRole("menuitem", { name: "Holy Grail" }));

    const codeOutput = screen.getByTestId("code-output");
    const gridContainer = screen.getByTestId("grid-container") as HTMLElement;

    // Holy Grail = 200px 1fr 200px columns, with named areas.
    expect(gridContainer.style.gridTemplateColumns).toBe("200px 1fr 200px");
    expect(codeOutput.textContent).toContain(
      "grid-template-columns: 200px 1fr 200px;",
    );
    expect(codeOutput.textContent).toContain("grid-template-areas:");
  });

  it("undo from the toolbar reverts a sidebar change across panels", async () => {
    render(<App />);
    const gridContainer = screen.getByTestId("grid-container") as HTMLElement;

    await userEvent.click(
      within(screen.getByTestId("columns-section")).getByRole("button", {
        name: "+ Add",
      }),
    );
    expect(gridContainer.style.gridTemplateColumns).toBe("1fr 1fr 1fr 1fr");

    await userEvent.click(screen.getByRole("button", { name: "Undo" }));
    expect(gridContainer.style.gridTemplateColumns).toBe("1fr 1fr 1fr");
  });
});
