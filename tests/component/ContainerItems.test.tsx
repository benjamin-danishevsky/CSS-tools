import { describe, it, expect, beforeEach } from "vitest";
import {
  createEvent,
  fireEvent,
  render,
  screen,
  within,
} from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import Canvas from "../../src/components/Canvas/Canvas";
import FlexCanvas from "../../src/components/FlexCanvas/FlexCanvas";
import { useModeStore } from "../../src/store/modeStore";
import type {
  FlexContainer,
  FlexItemNode,
  GridContainer,
  GridItemNode,
} from "../../src/types/layout";
import { pageStore, seedPage } from "../fixtures/pages";

function flexItem(
  id: string,
  label: string,
  extra: Partial<FlexItemNode> = {},
): FlexItemNode {
  return {
    id,
    label,
    color: "#ffffff",
    grow: 0,
    shrink: 1,
    basis: { value: 0, unit: "auto" },
    order: 0,
    ...extra,
  };
}

function flexContainer(items: FlexItemNode[]): FlexContainer {
  return {
    kind: "flex",
    direction: "row",
    wrap: "nowrap",
    justifyContent: "space-between",
    alignItems: "center",
    alignContent: "stretch",
    gap: { row: 8, column: 8 },
    items,
  };
}

function gridItem(
  id: string,
  label: string,
  row: number,
  extra: Partial<GridItemNode> = {},
): GridItemNode {
  return {
    id,
    label,
    color: "#000000",
    gridColumnStart: 1,
    gridColumnEnd: 2,
    gridRowStart: row,
    gridRowEnd: row + 1,
    ...extra,
  };
}

function gridContainer(
  items: GridItemNode[],
  extra: Partial<GridContainer> = {},
): GridContainer {
  return {
    kind: "grid",
    columns: [{ id: "c1", value: 1, unit: "fr" }],
    rows: [
      { id: "r1", value: 1, unit: "fr" },
      { id: "r2", value: 1, unit: "fr" },
    ],
    gap: { row: 8, column: 8 },
    justifyItems: "stretch",
    alignItems: "stretch",
    justifyContent: "stretch",
    alignContent: "stretch",
    gridTemplateAreas: null,
    items,
    ...extra,
  };
}

const header = gridItem("h", "Header", 1, {
  inner: flexContainer([flexItem("l", "Logo"), flexItem("n", "Nav")]),
});

// The preview ignores the pointer (`pointer-events: none`), which user-event
// refuses to click by default; a real browser sends that click to the parent.
const clickThrough = () => userEvent.setup({ pointerEventsCheck: 0 });

describe("container items on the grid canvas", () => {
  beforeEach(() => {
    useModeStore.setState({ mode: "grid" });
    seedPage("grid", gridContainer([header, gridItem("p", "Plain", 2)]));
  });

  it("renders the inner items inside the container item", () => {
    render(<Canvas />);
    const el = screen.getByTestId("grid-item-h");
    expect(within(el).getByText("Logo")).toBeInTheDocument();
    expect(within(el).getByText("Nav")).toBeInTheDocument();
  });

  it("styles the container item as the inner container, without padding or caption", () => {
    render(<Canvas />);
    const el = screen.getByTestId("grid-item-h");
    expect(el).toHaveStyle({ display: "flex", padding: "0px" });
    expect(el.style.flexDirection).toBe("row");
    expect(el.style.justifyContent).toBe("space-between");
    expect(el.style.gridRow).toBe("1 / 2");
    expect(el).not.toHaveClass("flex-col", "items-center", "justify-center");
    expect(within(el).queryByText(/col \d/)).toBeNull();
  });

  it("straddles the badge over the top edge so it hides little content", () => {
    render(<Canvas />);
    const badge = screen.getByTestId("container-badge-h");
    expect(badge.style.top).toBe("0px");
    expect(badge.style.left).toBe("6px");
    expect(badge.style.transform).toBe("translateY(-50%)");
    expect(badge.style.fontSize).toBe("10px");
  });

  it("does not let a drag highlight the preview text", () => {
    render(<Canvas />);
    expect(screen.getByTestId("grid-item-h").style.userSelect).toBe("none");
  });

  it("gives an item with inner items no minimum size", () => {
    render(<Canvas />);
    const el = screen.getByTestId("grid-item-h");
    expect(el.style.minWidth).toBe("");
    expect(el.style.minHeight).toBe("");
  });

  it("stretches the drag preview under non-stretch alignment", () => {
    seedPage(
      "grid",
      gridContainer([header], {
        justifyItems: "center",
        alignItems: "center",
      }),
    );
    render(<Canvas />);
    // jsdom has no layout: give the second cell a rect to drag onto.
    screen.getAllByTestId("grid-cell")[1].getBoundingClientRect = () =>
      new DOMRect(0, 100, 100, 100);
    const el = screen.getByTestId("grid-item-h");
    const pointer = (type: "pointerDown" | "pointerMove", y: number) => {
      const event = createEvent[type](el, { button: 0 });
      Object.defineProperties(event, {
        pointerId: { value: 1 },
        clientX: { value: 50 },
        clientY: { value: y },
      });
      fireEvent(el, event);
    };
    pointer("pointerDown", 50);
    pointer("pointerMove", 150);
    expect(screen.getByTestId("drag-preview")).toHaveStyle({
      justifySelf: "stretch",
      alignSelf: "stretch",
    });
  });

  it("shows the label as a badge that ignores the pointer", () => {
    render(<Canvas />);
    const badge = screen.getByTestId("container-badge-h");
    expect(badge).toHaveTextContent("Header");
    expect(badge).toHaveStyle({
      position: "absolute",
      pointerEvents: "none",
      backgroundColor: "#000000",
      color: "#fff",
    });
  });

  it("names a container with an empty label in its badge", () => {
    seedPage("grid", gridContainer([{ ...header, label: "" }]));
    render(<Canvas />);
    expect(screen.getByTestId("container-badge-h")).toHaveTextContent(
      "Untitled item",
    );
  });

  it("draws the colour edge as an overlay that takes no space", () => {
    render(<Canvas />);
    const outline = screen.getByTestId("container-outline-h");
    expect(screen.getByTestId("grid-item-h")).toContainElement(outline);
    expect(outline).toHaveStyle({
      position: "absolute",
      pointerEvents: "none",
      border: "2px solid #000000",
    });
  });

  it("selects the parent when an inner preview item is clicked", async () => {
    render(<Canvas />);
    await clickThrough().click(screen.getByText("Logo"));
    expect(pageStore("grid").getState().selectedItemId).toBe("h");
    expect(screen.getByTestId("grid-item-h").style.boxShadow).toContain(
      "var(--color-accent)",
    );
  });

  it("leaves plain items unchanged", () => {
    render(<Canvas />);
    const el = screen.getByTestId("grid-item-p");
    expect(el).toHaveStyle({ padding: "8px 12px" });
    expect(el).toHaveClass("flex", "flex-col", "items-center");
    expect(within(el).getByText("col 1/2, row 2/3")).toBeInTheDocument();
    expect(screen.queryByTestId("container-badge-p")).toBeNull();
    expect(screen.queryByTestId("container-outline-p")).toBeNull();
  });

  it("renders an empty inner grid without crashing", () => {
    const empty = gridContainer([], { columns: [], rows: [] });
    seedPage("grid", gridContainer([{ ...header, inner: empty }]));
    render(<Canvas />);
    expect(screen.getByTestId("grid-item-h")).toHaveStyle({
      display: "grid",
      minWidth: "72px",
      minHeight: "40px",
    });
    expect(screen.getByTestId("container-badge-h")).toBeInTheDocument();
  });

  it("keeps cells and resize handles sized under non-stretch alignment", () => {
    seedPage(
      "grid",
      gridContainer([header], {
        justifyItems: "center",
        alignItems: "center",
      }),
    );
    render(<Canvas />);
    expect(screen.getByTestId("grid-container").style.justifyItems).toBe(
      "center",
    );
    for (const cell of screen.getAllByTestId("grid-cell")) {
      expect(cell).toHaveStyle({ justifySelf: "stretch", alignSelf: "stretch" });
    }
    expect(screen.getByTestId("col-resize-c1").style.alignSelf).toBe("stretch");
    expect(screen.getByTestId("row-resize-r1").style.justifySelf).toBe(
      "stretch",
    );
  });
});

describe("container items on the flex canvas", () => {
  const card = flexItem("c", "Card", {
    color: "#000000",
    inner: gridContainer([gridItem("t", "Title", 1)]),
  });

  beforeEach(() => {
    useModeStore.setState({ mode: "flex" });
    seedPage("flex", flexContainer([card, flexItem("p", "Plain")]));
  });

  const items = () => screen.getAllByTestId("flex-item");

  it("renders a grid inside a flex item", () => {
    render(<FlexCanvas />);
    const el = items()[0];
    expect(el).toHaveStyle({ display: "grid", padding: "0px" });
    expect(el.style.gridTemplateRows).toBe("1fr 1fr");
    expect(el.style.flex).toBe("0 1 auto");
    expect(within(el).getByText("Title")).toBeInTheDocument();
    expect(screen.getByTestId("container-badge-c")).toHaveTextContent("Card");
    expect(screen.getByTestId("container-outline-c")).toHaveStyle({
      pointerEvents: "none",
    });
  });

  it("is a focusable div with the button role, not a button", () => {
    render(<FlexCanvas />);
    const el = items()[0];
    expect(el.tagName).toBe("DIV");
    expect(el).toHaveAttribute("role", "button");
    expect(el).toHaveAttribute("tabindex", "0");
    expect(el).toHaveAttribute("aria-pressed", "false");
    expect(el).toHaveAccessibleName("Card");
  });

  it("selects the parent when an inner preview item is clicked", async () => {
    render(<FlexCanvas />);
    await clickThrough().click(screen.getByText("Title"));
    expect(pageStore("flex").getState().selectedItemId).toBe("c");
    expect(items()[0]).toHaveAttribute("aria-pressed", "true");
  });

  it("does not let a drag highlight the preview text", () => {
    render(<FlexCanvas />);
    expect(items()[0].style.userSelect).toBe("none");
  });

  it.each([
    ["flex", flexContainer([])],
    ["grid", gridContainer([], { columns: [], rows: [] })],
  ])("keeps an item with an empty inner %s big enough to click", (_, inner) => {
    seedPage("flex", flexContainer([{ ...card, inner }]));
    render(<FlexCanvas />);
    expect(items()[0]).toHaveStyle({ minWidth: "72px", minHeight: "40px" });
  });

  it("leaves plain items as buttons with their padding", () => {
    render(<FlexCanvas />);
    const el = items()[1];
    expect(el.tagName).toBe("BUTTON");
    expect(el).toHaveStyle({ padding: "12px 16px" });
    expect(el.textContent).toBe("Plain");
  });
});
