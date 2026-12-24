import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import App from "../../src/App";
import { useModeStore } from "../../src/store/modeStore";
import type {
  FlexContainer,
  FlexItemNode,
  GridContainer,
  GridItemNode,
} from "../../src/types/layout";
import { pageStore, seedPage } from "../fixtures/pages";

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

function navInner(): FlexContainer {
  return {
    kind: "flex",
    direction: "row",
    wrap: "nowrap",
    justifyContent: "space-between",
    alignItems: "stretch",
    alignContent: "stretch",
    gap: { row: 8, column: 8 },
    items: [
      flexItem("a", "Logo"),
      flexItem("b", "Links"),
      flexItem("c", "Sign in"),
    ],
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

/** A grid page whose item `h` ("Header") holds a flex nav. */
function seedHeader() {
  seedPage(
    "grid",
    gridContainer([
      gridItem("h", "Header", [1, 3], [1, 2], { inner: navInner() }),
      gridItem("m", "Main", [1, 2], [2, 3]),
    ]),
  );
}

const grid = () => pageStore("grid").getState();
const actualSizeButton = () =>
  screen.getByRole("button", { name: "Actual size" });
// Inner previews ignore the pointer; a real browser sends the click on.
const setup = () => userEvent.setup({ pointerEventsCheck: 0 });

/** The size reported for the on-page Header item; other elements are 0×0. */
let headerSize = { width: 912, height: 80 };
const realRect = Element.prototype.getBoundingClientRect;

function rect(width: number, height: number): DOMRect {
  return {
    x: 0,
    y: 0,
    left: 0,
    top: 0,
    right: width,
    bottom: height,
    width,
    height,
    toJSON: () => {},
  } as DOMRect;
}

async function enterHeaderAndToggle() {
  const user = setup();
  render(<App />);
  await user.dblClick(screen.getByTestId("grid-item-h"));
  await user.click(actualSizeButton());
  return user;
}

describe("Actual size view", () => {
  beforeEach(() => {
    headerSize = { width: 912, height: 80 };
    Element.prototype.getBoundingClientRect = function (this: Element) {
      return this.matches('[data-item-id="h"]')
        ? rect(headerSize.width, headerSize.height)
        : rect(0, 0);
    };
    useModeStore.setState({ mode: "grid" });
    seedHeader();
  });

  afterEach(() => {
    Element.prototype.getBoundingClientRect = realRect;
    vi.restoreAllMocks();
  });

  it("shows the inner layout at the measured on-page size", async () => {
    await enterHeaderAndToggle();
    expect(actualSizeButton()).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByText("Header — 912 × 80px")).toBeInTheDocument();
    const box = screen.getByTestId("actual-size-box");
    expect(box).toHaveStyle({
      width: "912px",
      height: "80px",
      display: "flex",
    });
    // The inner layout is shown inside it, in place of the editable canvas.
    expect(within(box).getByText("Logo")).toBeInTheDocument();
    expect(within(box).getByText("Sign in")).toBeInTheDocument();
    expect(screen.queryByTestId("flex-container")).toBeNull();
  });

  it("the button is off by default and toggles back to the editable canvas", async () => {
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    expect(actualSizeButton()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByTestId("actual-size-box")).toBeNull();

    await user.click(actualSizeButton());
    await user.click(actualSizeButton());
    expect(actualSizeButton()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByTestId("actual-size-box")).toBeNull();
    expect(screen.getByTestId("flex-container")).toBeInTheDocument();
  });

  it("is view-only", async () => {
    const user = await enterHeaderAndToggle();
    const box = screen.getByTestId("actual-size-box");
    await user.click(within(box).getByText("Logo"));
    await user.dblClick(within(box).getByText("Links"));
    expect(grid().selectedItemId).toBeNull();
    expect(grid().editingItemId).toBe("h");
    expect(within(box).queryAllByRole("button")).toHaveLength(0);
  });

  it("turns off when exiting or when undo moves the view", async () => {
    const user = await enterHeaderAndToggle();
    await user.click(screen.getByRole("button", { name: "Exit" }));
    await user.dblClick(screen.getByTestId("grid-item-h"));
    expect(actualSizeButton()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByTestId("actual-size-box")).toBeNull();
    expect(screen.getByTestId("flex-container")).toBeInTheDocument();

    // A page-level change, then back inside with Actual size on.
    await user.click(screen.getByRole("button", { name: "Exit" }));
    act(() => grid().setGap({ row: 30 }));
    await user.dblClick(screen.getByTestId("grid-item-h"));
    await user.click(actualSizeButton());
    expect(screen.getByTestId("actual-size-box")).toBeInTheDocument();

    // Undo moves the view to page level; entering again finds it off.
    await user.click(screen.getByTestId("undo-btn"));
    expect(grid().editingItemId).toBeNull();
    await user.dblClick(screen.getByTestId("grid-item-h"));
    expect(actualSizeButton()).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByTestId("actual-size-box")).toBeNull();
  });

  it("re-measures on window resize", async () => {
    await enterHeaderAndToggle();
    expect(screen.getByText("Header — 912 × 80px")).toBeInTheDocument();
    headerSize = { width: 600, height: 80 };
    act(() => {
      fireEvent(window, new Event("resize"));
    });
    expect(screen.getByText("Header — 600 × 80px")).toBeInTheDocument();
    expect(screen.getByTestId("actual-size-box")).toHaveStyle({
      width: "600px",
      height: "80px",
    });
  });

  it("re-measures when the page changes while it is on", async () => {
    await enterHeaderAndToggle();
    headerSize = { width: 450, height: 120 };
    act(() => grid().setGap({ row: 30 }));
    expect(screen.getByText("Header — 450 × 120px")).toBeInTheDocument();
    expect(screen.queryByTestId("actual-size-measure")).toBeNull();
  });

  it("rounds fractional sizes in the caption", async () => {
    headerSize = { width: 911.6, height: 79.4 };
    await enterHeaderAndToggle();
    expect(screen.getByText("Header — 912 × 79px")).toBeInTheDocument();
  });

  it("handles an item rendered at 0×0", async () => {
    const error = vi.spyOn(console, "error");
    headerSize = { width: 0, height: 0 };
    await enterHeaderAndToggle();
    expect(screen.getByText("Header — 0 × 0px")).toBeInTheDocument();
    expect(screen.getByTestId("actual-size-box")).toHaveStyle({
      width: "0px",
      height: "0px",
    });
    expect(error).not.toHaveBeenCalled();
  });

  it("removes the hidden page layer after measuring", async () => {
    await enterHeaderAndToggle();
    expect(screen.getByText("Header — 912 × 80px")).toBeInTheDocument();
    expect(screen.queryByTestId("actual-size-measure")).toBeNull();
    expect(
      document.querySelector('[aria-hidden="true"] [data-item-id="h"]'),
    ).toBeNull();
    // Only the drilled-in view is on screen: no page-level Header item.
    expect(screen.queryByTestId("grid-item-h")).toBeNull();
  });

  // Design review M1: a box larger than the area scrolls, at its true size.
  it("scrolls a box larger than the area, at its true size, by keyboard too", async () => {
    headerSize = { width: 1600, height: 900 };
    await enterHeaderAndToggle();
    const region = screen.getByRole("region", { name: "Actual size preview" });
    expect(region).toHaveAttribute("tabindex", "0");
    expect(region).toHaveClass("overflow-auto");
    expect(screen.getByTestId("actual-size-box")).toHaveStyle({
      width: "1600px",
      height: "900px",
      flexShrink: "0",
    });
    // Centred with auto margins, which drop to 0 when the box does not fit,
    // so nothing is cut off on the left or top.
    expect(region.firstElementChild).toHaveClass("m-auto");
  });

  // Design review M2: the view says it cannot be edited.
  it("says it is view only next to the size caption", async () => {
    await enterHeaderAndToggle();
    const note = screen.getByText("View only — turn off Actual size to edit");
    expect(note).toHaveStyle({ color: "var(--color-text-secondary)" });
    expect(note.closest("figcaption")).toBe(
      screen.getByText("Header — 912 × 80px").closest("figcaption"),
    );
  });

  it("text in the box cannot be selected", async () => {
    await enterHeaderAndToggle();
    expect(screen.getByTestId("actual-size-box")).toHaveStyle({
      userSelect: "none",
    });
  });

  // Design review nit: pressed differs by more than its colour.
  it("the pressed button has an accent ring and the unpressed one none", async () => {
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    expect(actualSizeButton().style.boxShadow).toBe("none");
    await user.click(actualSizeButton());
    expect(actualSizeButton().style.boxShadow).toBe(
      "inset 0 0 0 1px var(--color-accent)",
    );
    expect(actualSizeButton()).toHaveClass("font-semibold");
  });

  it("has no Actual size button while the item has no inner layout", async () => {
    seedPage("grid", gridContainer([gridItem("h", "Header", [1, 3], [1, 2])]));
    const user = setup();
    render(<App />);
    await user.dblClick(screen.getByTestId("grid-item-h"));
    expect(screen.queryByRole("button", { name: "Actual size" })).toBeNull();
  });
});
