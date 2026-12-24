import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  act,
} from "@testing-library/react";
import Canvas from "../../src/components/Canvas/Canvas";
import { useGridPage } from "../../src/store/pages";
import { gridRoot } from "../fixtures/pages";

describe("Canvas — track resize", () => {
  it("renders a column resize handle per column", () => {
    render(<Canvas />);
    const handles = screen.getAllByTestId(/^col-resize-/);
    expect(handles).toHaveLength(3);
  });

  it("renders a row resize handle per row", () => {
    render(<Canvas />);
    const handles = screen.getAllByTestId(/^row-resize-/);
    expect(handles).toHaveLength(3);
  });

  it("uses a col-resize cursor on column handles", () => {
    render(<Canvas />);
    const [handle] = screen.getAllByTestId(/^col-resize-/);
    expect(handle.style.cursor).toBe("col-resize");
  });

  it("uses a row-resize cursor on row handles", () => {
    render(<Canvas />);
    const [handle] = screen.getAllByTestId(/^row-resize-/);
    expect(handle.style.cursor).toBe("row-resize");
  });

  it("resizes an fr column by dragging its boundary", () => {
    const colId = gridRoot().columns[0].id;
    render(<Canvas />);
    const handle = screen.getByTestId(`col-resize-${colId}`);

    fireEvent.pointerDown(handle, { clientX: 100, clientY: 0, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 150, clientY: 0, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientX: 150, clientY: 0, pointerId: 1 });

    // 1fr + 50px / 50 = 2fr
    expect(gridRoot().columns[0].value).toBe(2);
  });

  it("resizes a row by dragging its boundary", () => {
    const rowId = gridRoot().rows[0].id;
    render(<Canvas />);
    const handle = screen.getByTestId(`row-resize-${rowId}`);

    fireEvent.pointerDown(handle, { clientX: 0, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 0, clientY: 200, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientX: 0, clientY: 200, pointerId: 1 });

    // 1fr + 100px / 50 = 3fr
    expect(gridRoot().rows[0].value).toBe(3);
  });
});

describe("Canvas — item drag-to-place", () => {
  // Give each mocked cell a 100x100 rect based on its data-row/data-col.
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

  it("moves an item to the cell it is dropped on", () => {
    useGridPage.getState().addItem();
    const item = gridRoot().items[0];
    render(<Canvas />);
    mockCellRects();

    const itemEl = screen.getByTestId(`grid-item-${item.id}`);
    // Drag from cell (1,1) to cell (2,2): drop point (150,150).
    fireEvent.pointerDown(itemEl, { clientX: 50, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(itemEl, { clientX: 150, clientY: 150, pointerId: 1 });
    fireEvent.pointerUp(itemEl, { clientX: 150, clientY: 150, pointerId: 1 });

    const updated = gridRoot().items[0];
    expect(updated.gridColumnStart).toBe(2);
    expect(updated.gridColumnEnd).toBe(3);
    expect(updated.gridRowStart).toBe(2);
    expect(updated.gridRowEnd).toBe(3);
  });

  it("shows a drag preview while dragging", () => {
    useGridPage.getState().addItem();
    const item = gridRoot().items[0];
    render(<Canvas />);
    mockCellRects();

    const itemEl = screen.getByTestId(`grid-item-${item.id}`);
    fireEvent.pointerDown(itemEl, { clientX: 50, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(itemEl, { clientX: 150, clientY: 150, pointerId: 1 });

    expect(screen.getByTestId("drag-preview")).toBeInTheDocument();
  });
});

describe("Canvas — drag cancel and guards", () => {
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

  function setupItem() {
    useGridPage.getState().addItem();
    const item = gridRoot().items[0];
    render(<Canvas />);
    mockCellRects();
    const itemEl = screen.getByTestId(`grid-item-${item.id}`);
    return { item, itemEl };
  }

  function expectAtOrigin() {
    const after = gridRoot().items[0];
    expect(after.gridColumnStart).toBe(1);
    expect(after.gridColumnEnd).toBe(2);
    expect(after.gridRowStart).toBe(1);
    expect(after.gridRowEnd).toBe(2);
  }

  it("pointercancel on an item clears the preview and keeps the item in place", () => {
    const { itemEl } = setupItem();
    fireEvent.pointerDown(itemEl, {
      clientX: 50,
      clientY: 50,
      pointerId: 1,
      button: 0,
    });
    fireEvent.pointerMove(itemEl, { clientX: 150, clientY: 150, pointerId: 1 });
    expect(screen.getByTestId("drag-preview")).toBeInTheDocument();

    fireEvent.pointerCancel(itemEl, { pointerId: 1 });
    expect(screen.queryByTestId("drag-preview")).not.toBeInTheDocument();

    // A later move/up from the same pointer must not resume the old drag.
    fireEvent.pointerMove(itemEl, { clientX: 250, clientY: 250, pointerId: 1 });
    fireEvent.pointerUp(itemEl, { clientX: 250, clientY: 250, pointerId: 1 });
    expect(screen.queryByTestId("drag-preview")).not.toBeInTheDocument();
    expectAtOrigin();
  });

  it("pointercancel on a column handle restores the original width", () => {
    const colId = gridRoot().columns[0].id;
    render(<Canvas />);
    const handle = screen.getByTestId(`col-resize-${colId}`);

    fireEvent.pointerDown(handle, {
      clientX: 100,
      clientY: 0,
      pointerId: 1,
      button: 0,
    });
    fireEvent.pointerMove(handle, { clientX: 150, clientY: 0, pointerId: 1 });
    expect(gridRoot().columns[0].value).toBe(2);

    fireEvent.pointerCancel(handle, { pointerId: 1 });
    expect(gridRoot().columns[0].value).toBe(1);

    fireEvent.pointerMove(handle, { clientX: 250, clientY: 0, pointerId: 1 });
    expect(gridRoot().columns[0].value).toBe(1);
  });

  it("Escape during an item drag cancels it and keeps the item in place", () => {
    const { itemEl } = setupItem();
    fireEvent.pointerDown(itemEl, {
      clientX: 50,
      clientY: 50,
      pointerId: 1,
      button: 0,
    });
    fireEvent.pointerMove(itemEl, { clientX: 150, clientY: 150, pointerId: 1 });
    expect(screen.getByTestId("drag-preview")).toBeInTheDocument();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByTestId("drag-preview")).not.toBeInTheDocument();

    fireEvent.pointerUp(itemEl, { clientX: 150, clientY: 150, pointerId: 1 });
    expectAtOrigin();
  });

  it("Escape during a row resize restores the original height", () => {
    const rowId = gridRoot().rows[0].id;
    render(<Canvas />);
    const handle = screen.getByTestId(`row-resize-${rowId}`);

    fireEvent.pointerDown(handle, {
      clientX: 0,
      clientY: 100,
      pointerId: 1,
      button: 0,
    });
    fireEvent.pointerMove(handle, { clientX: 0, clientY: 200, pointerId: 1 });
    expect(gridRoot().rows[0].value).toBe(3);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(gridRoot().rows[0].value).toBe(1);

    fireEvent.pointerMove(handle, { clientX: 0, clientY: 300, pointerId: 1 });
    expect(gridRoot().rows[0].value).toBe(1);
  });

  it("a right-button press does not start an item drag", () => {
    const { itemEl } = setupItem();
    fireEvent.pointerDown(itemEl, {
      clientX: 50,
      clientY: 50,
      pointerId: 1,
      button: 2,
    });
    fireEvent.pointerMove(itemEl, { clientX: 150, clientY: 150, pointerId: 1 });
    expect(screen.queryByTestId("drag-preview")).not.toBeInTheDocument();
    fireEvent.pointerUp(itemEl, { clientX: 150, clientY: 150, pointerId: 1 });
    expectAtOrigin();
  });

  it("a right-button press on a resize handle does not resize", () => {
    const colId = gridRoot().columns[0].id;
    render(<Canvas />);
    const handle = screen.getByTestId(`col-resize-${colId}`);

    fireEvent.pointerDown(handle, {
      clientX: 100,
      clientY: 0,
      pointerId: 1,
      button: 2,
    });
    fireEvent.pointerMove(handle, { clientX: 150, clientY: 0, pointerId: 1 });
    expect(gridRoot().columns[0].value).toBe(1);
  });

  it("clicking an item selects it exactly once", () => {
    const original = useGridPage.getState().selectItem;
    const spy = vi.fn(original);
    useGridPage.setState({ selectItem: spy });
    try {
      const { item, itemEl } = setupItem();
      fireEvent.pointerDown(itemEl, {
        clientX: 50,
        clientY: 50,
        pointerId: 1,
        button: 0,
      });
      fireEvent.pointerUp(itemEl, { clientX: 50, clientY: 50, pointerId: 1 });
      fireEvent.click(itemEl);
      expect(spy).toHaveBeenCalledTimes(1);
      expect(spy).toHaveBeenCalledWith(item.id);
      expect(useGridPage.getState().selectedItemId).toBe(item.id);
    } finally {
      useGridPage.setState({ selectItem: original });
    }
  });
});

// Requirement: a track resize is exactly one undo step, however long the
// drag, and an abandoned resize (Escape / pointercancel) leaves no undo step.
describe("Canvas — track resize undo history", () => {
  // Wider than the 500ms undo grouping window, so each move would otherwise
  // be recorded as its own step.
  const PAUSE_MS = 800;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-23T12:00:00Z"));
    vi.advanceTimersByTime(PAUSE_MS);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const steps = () => useGridPage.temporal.getState().pastStates.length;

  function columnHandle() {
    const colId = gridRoot().columns[0].id;
    render(<Canvas />);
    const handle = screen.getByTestId(`col-resize-${colId}`);
    return handle;
  }

  function slowResize(handle: HTMLElement) {
    fireEvent.pointerDown(handle, {
      clientX: 100,
      clientY: 0,
      pointerId: 1,
      button: 0,
    });
    for (const x of [125, 150, 175, 200]) {
      vi.advanceTimersByTime(PAUSE_MS);
      fireEvent.pointerMove(handle, { clientX: x, clientY: 0, pointerId: 1 });
    }
  }

  it("records exactly one undo step for a slow multi-move resize", () => {
    const handle = columnHandle();
    const before = steps();

    slowResize(handle);
    vi.advanceTimersByTime(PAUSE_MS);
    fireEvent.pointerUp(handle, { clientX: 200, clientY: 0, pointerId: 1 });

    // 1fr + 100px / 50 = 3fr
    expect(gridRoot().columns[0].value).toBe(3);
    expect(steps()).toBe(before + 1);
  });

  it("a quick resize right after another edit is its own undo step", () => {
    const handle = columnHandle();
    act(() => useGridPage.getState().setGap({ row: 24 }));
    const before = steps();

    // Whole resize well inside the 500ms grouping window of the gap edit
    fireEvent.pointerDown(handle, {
      clientX: 100,
      clientY: 0,
      pointerId: 1,
      button: 0,
    });
    fireEvent.pointerMove(handle, { clientX: 150, clientY: 0, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientX: 150, clientY: 0, pointerId: 1 });

    expect(steps()).toBe(before + 1);
    act(() => useGridPage.getState().undo());
    expect(gridRoot().columns[0].value).toBe(1);
    expect(gridRoot().gap.row).toBe(24);
  });

  it("an edit right after a resize is not merged into the resize", () => {
    const handle = columnHandle();
    fireEvent.pointerDown(handle, {
      clientX: 100,
      clientY: 0,
      pointerId: 1,
      button: 0,
    });
    fireEvent.pointerMove(handle, { clientX: 150, clientY: 0, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientX: 150, clientY: 0, pointerId: 1 });
    const before = steps();

    act(() => useGridPage.getState().setGap({ row: 24 }));

    expect(steps()).toBe(before + 1);
  });

  it("one Undo after a resize returns the track to its starting size", () => {
    const handle = columnHandle();
    slowResize(handle);
    fireEvent.pointerUp(handle, { clientX: 200, clientY: 0, pointerId: 1 });

    act(() => useGridPage.getState().undo());
    expect(gridRoot().columns[0].value).toBe(1);
  });

  it("Escape mid-resize leaves no undo step and the starting size", () => {
    const handle = columnHandle();
    const before = steps();

    slowResize(handle);
    fireEvent.keyDown(document, { key: "Escape" });

    expect(gridRoot().columns[0].value).toBe(1);
    expect(steps()).toBe(before);
  });

  it("pointercancel mid-resize leaves no undo step and the starting size", () => {
    const handle = columnHandle();
    const before = steps();

    slowResize(handle);
    fireEvent.pointerCancel(handle, { pointerId: 1 });

    expect(gridRoot().columns[0].value).toBe(1);
    expect(steps()).toBe(before);
  });

  it("a resize that ends at its starting size records no undo step", () => {
    const handle = columnHandle();
    const before = steps();

    slowResize(handle);
    vi.advanceTimersByTime(PAUSE_MS);
    fireEvent.pointerMove(handle, { clientX: 100, clientY: 0, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientX: 100, clientY: 0, pointerId: 1 });

    expect(gridRoot().columns[0].value).toBe(1);
    expect(steps()).toBe(before);
  });

  it("undo tracking still works after unmounting mid-resize", () => {
    const handle = columnHandle();
    slowResize(handle);
    cleanup();

    expect(gridRoot().columns[0].value).toBe(1);
    const before = steps();
    vi.advanceTimersByTime(PAUSE_MS);
    useGridPage.getState().addColumn();
    expect(steps()).toBe(before + 1);
  });

  it("a second pointer on another handle cannot start a resize mid-drag", () => {
    const [a, b] = gridRoot().columns;
    render(<Canvas />);
    const handleA = screen.getByTestId(`col-resize-${a.id}`);
    const handleB = screen.getByTestId(`col-resize-${b.id}`);
    const before = steps();

    fireEvent.pointerDown(handleA, {
      clientX: 100,
      clientY: 0,
      pointerId: 1,
      button: 0,
    });
    fireEvent.pointerDown(handleB, {
      clientX: 300,
      clientY: 0,
      pointerId: 2,
      button: 0,
    });
    fireEvent.pointerMove(handleB, { clientX: 400, clientY: 0, pointerId: 2 });
    vi.advanceTimersByTime(PAUSE_MS);
    fireEvent.pointerMove(handleA, { clientX: 150, clientY: 0, pointerId: 1 });
    fireEvent.pointerUp(handleA, { clientX: 150, clientY: 0, pointerId: 1 });
    fireEvent.pointerUp(handleB, { clientX: 400, clientY: 0, pointerId: 2 });

    expect(gridRoot().columns[0].value).toBe(2);
    expect(gridRoot().columns[1].value).toBe(b.value);
    expect(steps()).toBe(before + 1);
  });
});

// Requirement: undo and redo move the view to the level where the change
// happened. A resize inside an item pauses undo tracking while it runs, and
// that must not change which level the next undo returns to.
describe("Canvas — track resize inside an item", () => {
  const PAUSE_MS = 800;

  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-23T12:00:00Z"));
    vi.advanceTimersByTime(PAUSE_MS);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const page = () => useGridPage.getState();

  /** A grid inside the first item, a page gap change, then drill in. */
  function setup() {
    if (gridRoot().items.length === 0) page().addItem();
    const itemId = gridRoot().items[0].id;
    page().makeContainer(itemId, "grid");
    page().breakUndoGroup();
    const gapBefore = gridRoot().gap.row;
    page().setGap({ row: gapBefore + 8 });
    page().breakUndoGroup();
    page().enterItem(itemId);
    const inner = () => {
      const found = gridRoot().items.find((i) => i.id === itemId)?.inner;
      if (found?.kind !== "grid") throw new Error("no inner grid");
      return found;
    };
    const colId = inner().columns[0].id;
    const startValue = inner().columns[0].value;
    render(<Canvas />);
    const handle = screen.getByTestId(`col-resize-${colId}`);
    return { itemId, gapBefore, inner, startValue, handle };
  }

  function slowResize(handle: HTMLElement) {
    fireEvent.pointerDown(handle, {
      clientX: 100,
      clientY: 0,
      pointerId: 1,
      button: 0,
    });
    for (const x of [125, 150, 175, 200]) {
      vi.advanceTimersByTime(PAUSE_MS);
      fireEvent.pointerMove(handle, { clientX: x, clientY: 0, pointerId: 1 });
    }
  }

  it("after an abandoned inner resize, undo of the page change goes to page level", () => {
    const { gapBefore, inner, startValue, handle } = setup();

    slowResize(handle);
    fireEvent.keyDown(document, { key: "Escape" });
    expect(inner().columns[0].value).toBe(startValue);

    act(() => page().undo());
    expect(page().editingItemId).toBeNull();
    expect(gridRoot().gap.row).toBe(gapBefore);
  });

  it("a completed inner resize undoes back into the item", () => {
    const { itemId, gapBefore, inner, startValue, handle } = setup();

    slowResize(handle);
    fireEvent.pointerUp(handle, { clientX: 200, clientY: 0, pointerId: 1 });
    expect(inner().columns[0].value).not.toBe(startValue);
    act(() => page().exitItem());

    act(() => page().undo());
    expect(page().editingItemId).toBe(itemId);
    expect(inner().columns[0].value).toBe(startValue);
    expect(gridRoot().gap.row).toBe(gapBefore + 8);

    act(() => page().undo());
    expect(page().editingItemId).toBeNull();
    expect(gridRoot().gap.row).toBe(gapBefore);
  });
});
