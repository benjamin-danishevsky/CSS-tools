import { describe, it, expect } from "vitest";
import { render, screen, act } from "@testing-library/react";
import Canvas from "../../src/components/Canvas/Canvas";
import CodePanel from "../../src/components/CodePanel/CodePanel";
import { useGridPage } from "../../src/store/pages";
import { gridRoot } from "../fixtures/pages";

function addItemWithColor(color: string): string {
  act(() => {
    useGridPage.getState().addItem();
  });
  const items = gridRoot().items;
  const id = items[items.length - 1].id;
  act(() => {
    const root = gridRoot();
    useGridPage.setState({
      root: {
        ...root,
        items: root.items.map((it) => (it.id === id ? { ...it, color } : it)),
      },
    });
  });
  return id;
}

describe("Grid canvas label colour", () => {
  it("uses black text on a light yellow item", () => {
    const id = addItemWithColor("#fdcb6e");
    render(<Canvas />);
    expect(screen.getByTestId(`grid-item-${id}`)).toHaveStyle({
      color: "#000",
    });
  });

  it("uses white text on a dark purple item", () => {
    const id = addItemWithColor("#6c5ce7");
    render(<Canvas />);
    expect(screen.getByTestId(`grid-item-${id}`)).toHaveStyle({
      color: "#fff",
    });
  });
});

describe("Copy button text colour", () => {
  it("uses the on-accent colour so it stays readable in both themes", () => {
    render(<CodePanel />);
    expect(
      screen.getByRole("button", { name: "Copy CSS" }).getAttribute("style"),
    ).toContain("color: var(--color-on-accent)");
  });
});
