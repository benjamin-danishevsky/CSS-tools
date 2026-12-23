import { describe, it, expect } from "vitest";
import { render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import App from "../../src/App";

const flexItems = () =>
  within(screen.getByTestId("flex-container")).getAllByRole("button");

describe("App — Grid/Flex mode (UI only)", () => {
  it("switching to Flex shows the flex canvas instead of the grid", async () => {
    render(<App />);
    expect(screen.getByTestId("grid-container")).toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Flexbox" }));

    expect(screen.getByTestId("flex-container")).toBeInTheDocument();
    expect(screen.queryByTestId("grid-container")).not.toBeInTheDocument();
  });

  it("flex sidebar changes update both the canvas and the code panel", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Flexbox" }));

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "flex-direction" }),
      "column",
    );
    await userEvent.click(screen.getByRole("button", { name: "Add item" }));

    const container = screen.getByTestId("flex-container") as HTMLElement;
    expect(container.style.flexDirection).toBe("column");
    expect(flexItems()).toHaveLength(4);
    const code = screen.getByTestId("code-output").textContent ?? "";
    expect(code).toContain("flex-direction: column;");
    expect(code).toContain(".item-4");
  });

  it("switching modes keeps each layout", async () => {
    render(<App />);
    await userEvent.click(screen.getByRole("button", { name: "Flexbox" }));
    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "flex-direction" }),
      "column",
    );
    await userEvent.click(screen.getByRole("button", { name: "Add item" }));

    await userEvent.click(screen.getByRole("button", { name: "Grid" }));
    const grid = screen.getByTestId("grid-container") as HTMLElement;
    expect(grid.style.gridTemplateColumns).toBe("1fr 1fr 1fr");
    expect(screen.queryByTestId("flex-container")).not.toBeInTheDocument();

    await userEvent.click(screen.getByRole("button", { name: "Flexbox" }));
    const container = screen.getByTestId("flex-container") as HTMLElement;
    expect(container.style.flexDirection).toBe("column");
    expect(flexItems()).toHaveLength(4);
  });
});
