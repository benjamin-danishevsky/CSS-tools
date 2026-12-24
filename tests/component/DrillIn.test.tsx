import { StrictMode } from "react";
import { describe, it, expect, beforeEach } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../../src/App";
import { findRootItem } from "../../src/lib/tree";
import { useModeStore } from "../../src/store/modeStore";
import type {
  Container,
  FlexContainer,
  FlexItemNode,
  GridContainer,
  GridItemNode,
} from "../../src/types/layout";
import { gridRoot, pageStore, seedPage } from "../fixtures/pages";

function flexItem(id: string, label: string): FlexItemNode {
  return {
    id,
    label,
    color: "#ffffff",
    grow: 0,
    shrink: 1,
    basis: { value: 0, unit: "auto" },
    order: 0,
  };
}

function flexContainer(items: FlexItemNode[]): FlexContainer {
  return {
    kind: "flex",
    direction: "row",
    wrap: "nowrap",
    justifyContent: "flex-start",
    alignItems: "stretch",
    alignContent: "stretch",
    gap: { row: 8, column: 8 },
    items,
  };
}

function gridItem(
  id: string,
  label: string,
  cols: [number, number],
  rows: [number, number],
  extra: Partial<GridItemNode> = {},
): GridItemNode {
  return {
    id,
    label,
    color: "#000000",
    gridColumnStart: cols[0],
    gridColumnEnd: cols[1],
    gridRowStart: rows[0],
    gridRowEnd: rows[1],
    ...extra,
  };
}

function gridContainer(items: GridItemNode[]): GridContainer {
  return {
    kind: "grid",
    columns: [
      { id: "c1", value: 1, unit: "fr" },
      { id: "c2", value: 1, unit: "fr" },
    ],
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
  };
}

const main = gridItem("m", "Main", [1, 2], [2, 3]);

/** A grid page whose item `h` ("Header") holds `inner`, if given. */
function seedHeader(inner?: Container, label = "Header") {
  const header = gridItem("h", label, [1, 3], [1, 2], inner ? { inner } : {});
  seedPage("grid", gridContainer([header, main]));
}

const navInner = () =>
  flexContainer([
    flexItem("a", "Logo"),
    flexItem("b", "Links"),
    flexItem("c", "Sign in"),
  ]);

const grid = () => pageStore("grid").getState();
const breadcrumb = () =>
  screen.queryByRole("navigation", { name: "Breadcrumb" });
const innerOf = (id: string) => findRootItem(gridRoot(), id)?.inner;

// Inner previews ignore the pointer; a real browser sends the click to the item.
const setup = () => userEvent.setup({ pointerEventsCheck: 0 });

/** Give each grid cell a 100x100 rect from its data-row/data-col. */
function mockCellRects() {
  screen.getAllByTestId("grid-cell").forEach((cell) => {
    const el = cell as HTMLElement;
    const row = Number(el.dataset.row);
    const col = Number(el.dataset.col);
    el.getBoundingClientRect = () =>
      ({
        left: (col - 1) * 100,
        top: (row - 1) * 100,
        right: col * 100,
        bottom: row * 100,
        width: 100,
        height: 100,
        x: (col - 1) * 100,
        y: (row - 1) * 100,
        toJSON: () => {},
      }) as DOMRect;
  });
}

describe("drill-in editing", () => {
  beforeEach(() => {
    useModeStore.setState({ mode: "grid" });
    seedHeader();
  });

  it("double-clicking an item shows the breadcrumb and the empty state", async () => {
    const user = setup();
    render(<App />);
    expect(breadcrumb()).toBeNull();
    await user.dblClick(screen.getByTestId("grid-item-h"));
    expect(breadcrumb()).toHaveTextContent("Page›Header");
    expect(
      screen.getByRole("button", { name: "Make it a Grid" }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Make it a Flexbox" }),
    ).toBeInTheDocument();
    expect(grid().editingItemId).toBe("h");
  });

  it("Make it a Flexbox shows the flex canvas and flex sidebar for the inner layout", async () => {
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    await user.click(screen.getByRole("button", { name: "Make it a Flexbox" }));

    expect(innerOf("h")?.kind).toBe("flex");
    const canvas = screen.getByTestId("flex-container");
    expect(within(canvas).getAllByTestId("flex-item")).toHaveLength(3);
    expect(screen.getByText("Inside Header — Flexbox")).toBeInTheDocument();
    expect(screen.queryByTestId("grid-container")).toBeNull();
    expect(breadcrumb()).toHaveTextContent("Page›Header");
  });

  it("Enter on a focused grid item enters it", async () => {
    const user = setup();
    render(<App />);
    const item = screen.getByTestId("grid-item-h");
    expect(item).toHaveAttribute("tabindex", "0");
    act(() => item.focus());
    await user.keyboard("{Enter}");
    expect(grid().editingItemId).toBe("h");
    expect(breadcrumb()).toHaveTextContent("Page›Header");
  });

  it("Space on a focused grid item selects it without entering", async () => {
    const user = setup();
    render(<App />);
    act(() => screen.getByTestId("grid-item-h").focus());
    await user.keyboard(" ");
    expect(grid().selectedItemId).toBe("h");
    expect(grid().editingItemId).toBeNull();
  });

  it("the Edit inside button enters the selected item", async () => {
    const user = setup();
    render(<App />);
    expect(screen.queryByRole("button", { name: "Edit inside" })).toBeNull();
    await user.click(screen.getByTestId("sidebar-item-h"));
    await user.click(screen.getByRole("button", { name: "Edit inside" }));
    expect(grid().editingItemId).toBe("h");
    expect(breadcrumb()).toHaveTextContent("Page›Header");
  });

  it("Escape exits to page level and selects the item", async () => {
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    expect(breadcrumb()).not.toBeNull();
    await user.keyboard("{Escape}");
    expect(breadcrumb()).toBeNull();
    expect(grid().editingItemId).toBeNull();
    expect(grid().selectedItemId).toBe("h");
  });

  it("the Exit and Page buttons both go back to page level", async () => {
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    await user.click(screen.getByRole("button", { name: "Exit" }));
    expect(grid().editingItemId).toBeNull();

    await user.dblClick(screen.getByTestId("grid-item-h"));
    await user.click(screen.getByRole("button", { name: "Page" }));
    expect(grid().editingItemId).toBeNull();
    expect(grid().selectedItemId).toBe("h");
  });

  it("Escape while typing in a sidebar field does not exit", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    const field = screen.getByTestId("flex-gap-row");
    await user.clear(field);
    await user.type(field, "1");
    await user.keyboard("{Escape}");
    expect(breadcrumb()).not.toBeNull();
    expect(field).toHaveValue(1);
  });

  it("Escape during a drag cancels the drag and stays inside", async () => {
    seedHeader(gridContainer([gridItem("x", "Inner", [1, 2], [1, 2])]));
    render(<App />);
    act(() => grid().enterItem("h"));
    mockCellRects();
    const item = screen.getByTestId("grid-item-x");
    fireEvent.pointerDown(item, { clientX: 50, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(item, { clientX: 150, clientY: 150, pointerId: 1 });
    expect(screen.getByTestId("drag-preview")).toBeInTheDocument();

    fireEvent.keyDown(item, { key: "Escape" });
    expect(screen.queryByTestId("drag-preview")).toBeNull();
    expect(grid().editingItemId).toBe("h");
    expect(breadcrumb()).not.toBeNull();
    const inner = innerOf("h");
    expect(inner?.items[0]).toMatchObject({
      gridColumnStart: 1,
      gridRowStart: 1,
    });
  });

  it("Escape with the preset menu open closes the menu only", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    await user.click(screen.getByTestId("presets-btn"));
    expect(screen.getByRole("menu")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("menu")).toBeNull();
    expect(breadcrumb()).not.toBeNull();
    expect(grid().editingItemId).toBe("h");
  });

  it("Escape with an info tip open closes the tip; the next Escape exits", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    const [tip] = screen.getAllByRole("button", { name: /^What is/ });
    act(() => tip.focus());
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(grid().editingItemId).toBe("h");
    await user.keyboard("{Escape}");
    expect(grid().editingItemId).toBeNull();
  });

  it("Escape puts focus back on the item, even in StrictMode", async () => {
    seedHeader(navInner());
    const user = setup();
    render(
      <StrictMode>
        <App />
      </StrictMode>,
    );
    act(() => screen.getByTestId("grid-item-h").focus());
    await user.keyboard("{Enter}");
    expect(breadcrumb()).not.toBeNull();
    await user.keyboard("{Escape}");
    expect(breadcrumb()).toBeNull();
    expect(screen.getByTestId("grid-item-h")).toHaveFocus();
  });

  it("double-click right after a drag does not enter", async () => {
    const user = setup();
    render(<App />);
    mockCellRects();
    const item = screen.getByTestId("grid-item-h");
    // Header spans row 1; drop it on row 2.
    fireEvent.pointerDown(item, { clientX: 50, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(item, { clientX: 50, clientY: 150, pointerId: 1 });
    fireEvent.pointerUp(item, { clientX: 50, clientY: 150, pointerId: 1 });
    expect(findRootItem(gridRoot(), "h")).toMatchObject({ gridRowStart: 2 });

    await user.dblClick(screen.getByTestId("grid-item-h"));
    expect(grid().editingItemId).toBeNull();
    expect(breadcrumb()).toBeNull();
  });

  it("inner items cannot be entered", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    const [logo] = within(screen.getByTestId("flex-container")).getAllByTestId(
      "flex-item",
    );
    await user.dblClick(logo);
    expect(grid().editingItemId).toBe("h");
    expect(breadcrumb()).toHaveTextContent("Page›Header");
    expect(breadcrumb()).not.toHaveTextContent("Logo");

    // The inner item is selected, but offers no way in.
    expect(grid().selectedItemId).toBe("a");
    expect(screen.getByTestId("flex-item-label")).toHaveValue("Logo");
    expect(screen.queryByRole("button", { name: "Edit inside" })).toBeNull();

    act(() => logo.focus());
    await user.keyboard("{Enter}");
    expect(grid().editingItemId).toBe("h");
  });

  it("Remove inner layout asks first when the container has items", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    await user.click(
      screen.getByRole("button", { name: "Remove inner layout" }),
    );
    expect(screen.getByText("Remove 3 items?")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    expect(screen.queryByText("Remove 3 items?")).toBeNull();
    expect(innerOf("h")?.items).toHaveLength(3);

    await user.click(
      screen.getByRole("button", { name: "Remove inner layout" }),
    );
    await user.click(screen.getByRole("button", { name: "Remove" }));
    expect(innerOf("h")).toBeUndefined();
    expect(
      screen.getByRole("button", { name: "Make it a Grid" }),
    ).toBeInTheDocument();
    expect(grid().editingItemId).toBe("h");
  });

  it("Remove inner layout at page level removes an empty container straight away", async () => {
    seedHeader(flexContainer([]));
    const user = setup();
    render(<App />);
    await user.click(screen.getByTestId("sidebar-item-h"));
    await user.click(
      screen.getByRole("button", { name: "Remove inner layout" }),
    );
    expect(innerOf("h")).toBeUndefined();
    expect(grid().editingItemId).toBeNull();
  });

  it("the preset menu inside shows only presets of the inner kind and loads into the inner layout", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    // Start from different items, so the preset visibly replaces them.
    await user.click(
      screen.getByRole("button", { name: "Remove inner layout" }),
    );
    await user.click(screen.getByRole("button", { name: "Remove" }));
    await user.click(screen.getByRole("button", { name: "Make it a Flexbox" }));

    await user.click(screen.getByTestId("presets-btn"));
    const menu = screen.getByRole("menu");
    expect(
      within(menu).getByRole("menuitem", { name: "Navbar" }),
    ).toBeInTheDocument();
    expect(
      within(menu).queryByRole("menuitem", { name: "Holy Grail" }),
    ).toBeNull();
    await user.click(within(menu).getByRole("menuitem", { name: "Navbar" }));

    expect(innerOf("h")?.items.map((i) => i.label)).toEqual([
      "Logo",
      "Links",
      "Sign in",
    ]);
    // The page itself is untouched.
    expect(gridRoot().items.map((i) => i.label)).toEqual(["Header", "Main"]);
    expect(grid().editingItemId).toBe("h");
  });

  it("preset menu and Reset are disabled on the empty state", async () => {
    const user = setup();
    render(<App />);
    expect(screen.getByTestId("presets-btn")).toBeEnabled();
    expect(screen.getByTestId("reset-btn")).toBeEnabled();
    await user.dblClick(screen.getByTestId("grid-item-h"));
    expect(screen.getByTestId("presets-btn")).toBeDisabled();
    expect(screen.getByTestId("reset-btn")).toBeDisabled();
  });

  it("an empty label shows as 'Untitled item' in the breadcrumb and badge", async () => {
    seedHeader(navInner(), "");
    const user = setup();
    render(<App />);
    expect(screen.getByTestId("container-badge-h")).toHaveTextContent(
      "Untitled item",
    );
    await user.dblClick(screen.getByTestId("grid-item-h"));
    expect(breadcrumb()).toHaveTextContent("Page›Untitled item");
    expect(
      screen.getByText("Inside Untitled item — Flexbox"),
    ).toBeInTheDocument();
  });

  it("undo inside jumps back to page level for a page-level change", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    act(() => grid().setGap({ row: 30 }));
    await user.dblClick(screen.getByTestId("grid-item-h"));
    expect(breadcrumb()).not.toBeNull();

    await user.click(screen.getByTestId("undo-btn"));
    expect(breadcrumb()).toBeNull();
    expect(grid().editingItemId).toBeNull();
    expect(gridRoot().gap.row).toBe(8);
  });

  it("switching mode while inside and back returns inside the same item", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    await user.click(screen.getByRole("button", { name: "Flexbox" }));
    expect(breadcrumb()).toBeNull();
    await user.click(screen.getByRole("button", { name: "Grid" }));
    expect(breadcrumb()).toHaveTextContent("Page›Header");
    expect(screen.getByText("Inside Header — Flexbox")).toBeInTheDocument();
  });
});

describe("drill-in on the flex page", () => {
  const flex = () => pageStore("flex").getState();
  const rootItems = () =>
    within(screen.getByTestId("flex-container")).getAllByTestId("flex-item");

  beforeEach(() => {
    useModeStore.setState({ mode: "flex" });
    const card = {
      ...flexItem("k", "Card"),
      inner: gridContainer([gridItem("t", "Title", [1, 2], [1, 2])]),
    };
    seedPage("flex", flexContainer([flexItem("p", "Plain"), card]));
  });

  it("double-clicking a flex item enters it", async () => {
    const user = setup();
    render(<App />);
    await user.dblClick(rootItems()[0]);
    expect(flex().editingItemId).toBe("p");
    expect(breadcrumb()).toHaveTextContent("Page›Plain");
  });

  it("Enter on a focused flex item enters it instead of selecting it", async () => {
    const user = setup();
    render(<App />);
    act(() => rootItems()[0].focus());
    await user.keyboard("{Enter}");
    expect(flex().editingItemId).toBe("p");
    expect(flex().selectedItemId).toBeNull();
  });

  it("Space on a container item selects it without entering", async () => {
    const user = setup();
    render(<App />);
    const container = rootItems()[1];
    expect(container).toHaveAttribute("role", "button");
    act(() => container.focus());
    await user.keyboard(" ");
    expect(flex().selectedItemId).toBe("k");
    expect(flex().editingItemId).toBeNull();
  });

  it("leaving puts focus back on the item that was entered", async () => {
    const user = setup();
    render(<App />);
    act(() => rootItems()[1].focus());
    await user.keyboard("{Enter}");
    expect(screen.getByText("Inside Card — Grid")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Exit" }));
    expect(rootItems()[1]).toHaveFocus();
  });
});

describe("design review fixes", () => {
  beforeEach(() => {
    useModeStore.setState({ mode: "grid" });
  });

  it("H1: Escape on the remove confirm closes it and stays inside", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    await user.click(
      screen.getByRole("button", { name: "Remove inner layout" }),
    );
    expect(screen.getByRole("button", { name: "Cancel" })).toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByText("Remove 3 items?")).toBeNull();
    expect(grid().editingItemId).toBe("h");
    expect(
      screen.getByRole("button", { name: "Remove inner layout" }),
    ).toHaveFocus();
    expect(innerOf("h")?.items).toHaveLength(3);
  });

  it("H2: after Make it a Flexbox, focus goes to the Inside heading", async () => {
    seedHeader();
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    await user.click(screen.getByRole("button", { name: "Make it a Flexbox" }));
    const heading = screen.getByRole("heading", {
      name: "Inside Header — Flexbox",
    });
    expect(heading).toHaveAttribute("tabindex", "-1");
    expect(heading).toHaveFocus();
  });

  it("H2: an undo that moves the view to page level puts focus on the item", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    act(() => grid().setGap({ row: 30 }));
    await user.dblClick(screen.getByTestId("grid-item-h"));
    await user.click(screen.getByTestId("undo-btn"));
    // The Undo button is now disabled, so focus would otherwise be lost.
    expect(screen.getByTestId("undo-btn")).toBeDisabled();
    expect(breadcrumb()).toBeNull();
    expect(screen.getByTestId("grid-item-h")).toHaveFocus();
  });

  it("H2: an undo that moves the view into an item puts focus on the breadcrumb", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    act(() => {
      grid().enterItem("h");
      grid().setGap({ row: 30 });
      grid().exitItem();
    });
    await user.click(screen.getByTestId("undo-btn"));
    expect(grid().editingItemId).toBe("h");
    expect(within(breadcrumb()!).getByText("Header")).toHaveFocus();
  });

  it("H3: Edit inside comes first in the selected grid item editor", async () => {
    seedHeader();
    const user = setup();
    render(<App />);
    await user.click(screen.getByTestId("sidebar-item-h"));
    const edit = screen.getByRole("button", { name: "Edit inside" });
    const position = screen.getByText("Position");
    expect(
      edit.compareDocumentPosition(position) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("H3: Edit inside comes first in the selected flex item editor", async () => {
    useModeStore.setState({ mode: "flex" });
    seedPage("flex", flexContainer([flexItem("p", "Plain")]));
    const user = setup();
    render(<App />);
    await user.click(screen.getAllByTestId("flex-item-row")[0]);
    const edit = screen.getByRole("button", { name: "Edit inside" });
    const label = screen.getByTestId("flex-item-label");
    expect(
      edit.compareDocumentPosition(label) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it("M1: Escape on a sidebar select exits the item", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    act(() => screen.getByTestId("flex-direction-select").focus());
    await user.keyboard("{Escape}");
    expect(grid().editingItemId).toBeNull();
  });

  it("M2: Escape with a hover-opened info tip closes the tip only", async () => {
    seedHeader(navInner());
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    const [tip] = screen.getAllByRole("button", { name: /^What is/ });
    await user.hover(tip);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    expect(tip).not.toHaveFocus();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(grid().editingItemId).toBe("h");
  });

  it("M4: page-level grid items hint at double-click and brighten on hover", async () => {
    seedHeader(gridContainer([gridItem("x", "Inner", [1, 2], [1, 2])]));
    const user = setup();
    render(<App />);
    const header = screen.getByTestId("grid-item-h");
    expect(header).toHaveAttribute("title", "Double-click to edit inside");
    expect(header).toHaveClass("hover:brightness-110");
    await user.dblClick(header);
    const inner = screen.getByTestId("grid-item-x");
    expect(inner).not.toHaveAttribute("title");
    expect(inner).toHaveClass("hover:brightness-110");
  });

  it("M5: the badge has a background-coloured ring", () => {
    seedHeader(navInner());
    render(<App />);
    expect(screen.getByTestId("container-badge-h").style.boxShadow).toBe(
      "0 0 0 2px var(--color-bg)",
    );
  });
});
