import { describe, it, expect } from "vitest";
import { render, screen } from "@testing-library/react";
import NestedPreview from "../../src/components/NestedPreview";
import type { FlexItemNode, GridItemNode } from "../../src/types/layout";

function flexItem(id: string, label: string): FlexItemNode {
  return {
    id,
    label,
    color: "#000000",
    grow: 0,
    shrink: 1,
    basis: { value: 0, unit: "auto" },
    order: 0,
  };
}

const gridItem: GridItemNode = {
  id: "g1",
  label: "Hero",
  color: "#ffffff",
  gridColumnStart: 1,
  gridColumnEnd: 3,
  gridRowStart: 2,
  gridRowEnd: 3,
};

describe("NestedPreview", () => {
  it("renders inert, hidden items with their labels", () => {
    render(
      <NestedPreview
        kind="flex"
        items={[flexItem("a", "Logo"), flexItem("b", "Nav")]}
      />,
    );
    for (const label of ["Logo", "Nav"]) {
      const el = screen.getByText(label);
      expect(el.style.pointerEvents).toBe("none");
      expect(el).toHaveAttribute("aria-hidden", "true");
      expect(el.style.padding).toBe("12px 16px");
      expect(el.style.flex).toBe("0 1 auto");
    }
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("places a grid item by its lines, with no wrapper element", () => {
    const { container } = render(
      <NestedPreview kind="grid" items={[gridItem]} />,
    );
    const el = screen.getByText("Hero");
    expect(el.parentElement).toBe(container);
    expect(el.style.gridColumn).toBe("1 / 3");
    expect(el.style.gridRow).toBe("2 / 3");
    expect(el.style.padding).toBe("8px 12px");
  });

  it("renders nothing for no items", () => {
    const { container } = render(<NestedPreview kind="grid" items={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
