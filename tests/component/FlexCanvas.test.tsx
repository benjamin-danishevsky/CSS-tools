import { beforeEach, describe, it, expect, vi } from "vitest";
import { render, screen, within, fireEvent, act } from "@testing-library/react";
import FlexCanvas from "../../src/components/FlexCanvas";
import { useFlexPage } from "../../src/store/pages";
import { flexRoot } from "../fixtures/pages";
import { useModeStore } from "../../src/store/modeStore";

// The page (selection, actions) with its root container's fields on top.
const state = () => ({ ...useFlexPage.getState(), ...flexRoot() });

// The flex components show the active page, so switch to it.
beforeEach(() => useModeStore.getState().setMode("flex"));

const labels = () => state().items.map((i) => i.label);
const items = () =>
  within(screen.getByTestId("flex-container")).getAllByRole("button");

/** Three 100x50 items side by side. */
function mockRects() {
  items().forEach((el, i) => {
    el.getBoundingClientRect = () =>
      ({
        left: i * 100,
        right: (i + 1) * 100,
        top: 0,
        bottom: 50,
        width: 100,
        height: 50,
        x: i * 100,
        y: 0,
        toJSON: () => ({}),
      }) as DOMRect;
  });
}

const at = (clientX: number) => ({ clientX, clientY: 25, pointerId: 1 });

/** Renders, mocks rects, presses item 0 and clears history. */
function startDrag() {
  render(<FlexCanvas />);
  mockRects();
  const first = items()[0];
  fireEvent.click(first);
  useFlexPage.temporal.getState().clear();
  fireEvent.pointerDown(first, at(50));
  return first;
}

const history = () => useFlexPage.temporal.getState().pastStates.length;

function channel(v: number) {
  const s = v / 255;
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

/** WCAG relative luminance of an `rgb(r, g, b)` string. */
function luminance(rgb: string) {
  const [r, g, b] = rgb.match(/\d+/g)!.map(Number);
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

describe("FlexCanvas — layout", () => {
  it("sits on the shared dotted .canvas-surface background", () => {
    render(<FlexCanvas />);
    const surface = screen.getByTestId("flex-container").closest("section");
    expect(surface).toHaveClass("canvas-surface");
  });

  it("is a real flex container styled from the store", () => {
    render(<FlexCanvas />);
    act(() => {
      state().setContainer("direction", "column");
      state().setContainer("wrap", "wrap");
      state().setContainer("justifyContent", "center");
      state().setContainer("alignItems", "baseline");
      state().setContainer("alignContent", "space-evenly");
      state().setGap({ row: 4, column: 12 });
    });
    const { style } = screen.getByTestId("flex-container");
    expect(style.display).toBe("flex");
    expect(style.flexDirection).toBe("column");
    expect(style.flexWrap).toBe("wrap");
    expect(style.justifyContent).toBe("center");
    expect(style.alignItems).toBe("baseline");
    expect(style.alignContent).toBe("space-evenly");
    expect(style.gap).toBe("4px 12px");
    expect(style.outline).toContain("dashed var(--color-canvas-grid)");
  });

  it("applies flex, order, alignSelf and colour to items", () => {
    render(<FlexCanvas />);
    const id = state().items[0].id;
    expect(items()[0].style.flex).toBe("0 1 auto");
    act(() =>
      state().updateFlexItem(id, {
        grow: 1,
        basis: { value: 200, unit: "px" },
        order: 2,
        alignSelf: "center",
        color: "#000000",
      }),
    );
    const { style } = items()[0];
    expect(style.flex).toBe("1 1 200px");
    expect(style.order).toBe("2");
    expect(style.alignSelf).toBe("center");
    expect(style.backgroundColor).toBe("rgb(0, 0, 0)");
    expect(items()[0].dataset.index).toBe("0");
  });

  it("renders items as buttons named by their label", () => {
    render(<FlexCanvas />);
    expect(screen.getByRole("button", { name: "Item 2" })).toBe(items()[1]);
  });

  it("keeps label contrast at 4.5:1 or better on every palette colour", () => {
    render(<FlexCanvas />);
    act(() => {
      for (let i = 0; i < 7; i++) state().addItem();
    });
    expect(items()).toHaveLength(10);
    for (const el of items()) {
      const [dark, light] = [
        luminance(el.style.color),
        luminance(el.style.backgroundColor),
      ].sort((a, b) => a - b);
      expect((light + 0.05) / (dark + 0.05)).toBeGreaterThanOrEqual(4.5);
    }
  });

  it("shows an empty state when there are no items", () => {
    render(<FlexCanvas />);
    expect(screen.queryByText(/No items yet/)).toBeNull();
    act(() => {
      for (const item of state().items) state().removeItem(item.id);
    });
    expect(
      screen.getByText("No items yet — add one from the sidebar."),
    ).toBeInTheDocument();
  });

  it("selects an item on click and rings only that item", () => {
    render(<FlexCanvas />);
    fireEvent.click(items()[1]);
    expect(state().selectedItemId).toBe(state().items[1].id);
    expect(items()[1].style.boxShadow).toContain("var(--color-accent)");
    expect(items()[0].style.boxShadow).not.toContain("var(--color-accent)");
    expect(items()[1].getAttribute("aria-pressed")).toBe("true");
  });
});

describe("FlexCanvas — drag to reorder", () => {
  it("moves the dragged item to the item it is dropped on", () => {
    const first = startDrag();
    fireEvent.pointerMove(first, at(250));
    expect(items()[2].hasAttribute("data-drop-target")).toBe(true);
    fireEvent.pointerUp(first, at(250));
    expect(labels()).toEqual(["Item 2", "Item 3", "Item 1"]);
    expect(history()).toBe(1);
    expect(document.querySelector("[data-drop-target]")).toBeNull();
  });

  it("adds no undo step when dropped on itself", () => {
    const first = startDrag();
    fireEvent.pointerMove(first, at(60));
    expect(document.querySelector("[data-drop-target]")).toBeNull();
    fireEvent.pointerUp(first, at(60));
    expect(labels()).toEqual(["Item 1", "Item 2", "Item 3"]);
    expect(history()).toBe(0);
  });

  it("cancels the drop when the pointer leaves the items", () => {
    const first = startDrag();
    fireEvent.pointerMove(first, at(250));
    fireEvent.pointerMove(first, at(500));
    expect(document.querySelector("[data-drop-target]")).toBeNull();
    fireEvent.pointerUp(first, at(500));
    expect(labels()).toEqual(["Item 1", "Item 2", "Item 3"]);
    expect(history()).toBe(0);
  });

  it.each([
    ["Escape", () => fireEvent.keyDown(window, { key: "Escape" })],
    ["pointercancel", () => fireEvent.pointerCancel(items()[0], at(250))],
  ])("aborts on %s", (_name, abort) => {
    const first = startDrag();
    fireEvent.pointerMove(first, at(250));
    abort();
    expect(document.querySelector("[data-drop-target]")).toBeNull();
    fireEvent.pointerMove(first, at(150));
    fireEvent.pointerUp(first, at(150));
    expect(labels()).toEqual(["Item 1", "Item 2", "Item 3"]);
    expect(history()).toBe(0);
  });

  it.each([
    ["pointerUp", () => fireEvent.pointerUp(items()[0], at(50))],
    ["Escape", () => fireEvent.keyDown(window, { key: "Escape" })],
    ["pointercancel", () => fireEvent.pointerCancel(items()[0], at(50))],
  ])("dims the dragged item only until %s", (_name, finish) => {
    const first = startDrag();
    expect(first.style.opacity).toBe("0.6");
    expect(first.style.cursor).toBe("grabbing");
    expect(items()[1].style.opacity).toBe("");
    finish();
    expect(first.style.opacity).toBe("");
    expect(first.style.cursor).toBe("grab");
  });

  it("releases pointer capture on Escape", () => {
    render(<FlexCanvas />);
    const first = items()[0];
    const capture = vi.fn();
    const release = vi.fn();
    first.setPointerCapture = capture;
    first.releasePointerCapture = release;
    fireEvent.pointerDown(first, { ...at(50), pointerId: 7 });
    expect(capture).toHaveBeenCalledWith(7);
    expect(release).not.toHaveBeenCalled();
    fireEvent.keyDown(window, { key: "Escape" });
    expect(release).toHaveBeenCalledWith(7);
  });

  it("ignores non-primary mouse buttons", () => {
    render(<FlexCanvas />);
    mockRects();
    const first = items()[0];
    fireEvent.pointerDown(first, { ...at(50), button: 2 });
    fireEvent.pointerMove(first, at(250));
    fireEvent.pointerUp(first, at(250));
    expect(labels()).toEqual(["Item 1", "Item 2", "Item 3"]);
  });

  it("is disabled while any item has a non-zero order", () => {
    act(() => state().updateFlexItem(state().items[1].id, { order: 1 }));
    const first = startDrag();
    fireEvent.pointerMove(first, at(250));
    expect(document.querySelector("[data-drop-target]")).toBeNull();
    fireEvent.pointerUp(first, at(250));
    expect(labels()).toEqual(["Item 1", "Item 2", "Item 3"]);
    expect(history()).toBe(0);
    expect(first.style.cursor).toBe("default");
  });
});

describe("FlexCanvas accessible names and hints", () => {
  it('names an item with an empty label "Untitled item"', () => {
    act(() => state().updateFlexItem(state().items[0].id, { label: "" }));
    render(<FlexCanvas />);
    expect(
      screen.getByRole("button", { name: "Untitled item" }),
    ).toBeInTheDocument();
  });

  it("says drag to reorder is off only while an item has an order value", () => {
    render(<FlexCanvas />);
    expect(screen.queryByText(/Drag to reorder is off/)).toBeNull();

    const id = state().items[0].id;
    act(() => state().updateFlexItem(id, { order: 1 }));
    expect(
      screen.getByText(
        "Drag to reorder is off while an item has an order value.",
      ),
    ).toBeInTheDocument();

    act(() => state().updateFlexItem(id, { order: 0 }));
    expect(screen.queryByText(/Drag to reorder is off/)).toBeNull();
  });

  it("gives items a hover state", () => {
    render(<FlexCanvas />);
    expect(items()[0]).toHaveClass("hover:brightness-110");
  });
});
