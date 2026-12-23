import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  render,
  screen,
  fireEvent,
  cleanup,
  act,
} from "@testing-library/react";
import Canvas from "../../src/components/Canvas/Canvas";
import { useGridStore } from "../../src/store/gridStore";

beforeEach(() => {
  useGridStore.getState().reset();
});

describe("Canvas — track resize", () => {
  it("renders a column resize handle per column", () => {
    const { container } = render(<Canvas />);
    const handles = container.querySelectorAll('[data-testid^="col-resize-"]');
    expect(handles).toHaveLength(3);
  });

  it("renders a row resize handle per row", () => {
    const { container } = render(<Canvas />);
    const handles = container.querySelectorAll('[data-testid^="row-resize-"]');
    expect(handles).toHaveLength(3);
  });

  it("uses a col-resize cursor on column handles", () => {
    const { container } = render(<Canvas />);
    const handle = container.querySelector(
      '[data-testid^="col-resize-"]',
    ) as HTMLElement;
    expect(handle.style.cursor).toBe("col-resize");
  });

  it("uses a row-resize cursor on row handles", () => {
    const { container } = render(<Canvas />);
    const handle = container.querySelector(
      '[data-testid^="row-resize-"]',
    ) as HTMLElement;
    expect(handle.style.cursor).toBe("row-resize");
  });

  it("resizes an fr column by dragging its boundary", () => {
    const colId = useGridStore.getState().columns[0].id;
    const { container } = render(<Canvas />);
    const handle = container.querySelector(
      `[data-testid="col-resize-${colId}"]`,
    ) as HTMLElement;

    fireEvent.pointerDown(handle, { clientX: 100, clientY: 0, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 150, clientY: 0, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientX: 150, clientY: 0, pointerId: 1 });

    // 1fr + 50px / 50 = 2fr
    expect(useGridStore.getState().columns[0].value).toBe(2);
  });

  it("resizes a row by dragging its boundary", () => {
    const rowId = useGridStore.getState().rows[0].id;
    const { container } = render(<Canvas />);
    const handle = container.querySelector(
      `[data-testid="row-resize-${rowId}"]`,
    ) as HTMLElement;

    fireEvent.pointerDown(handle, { clientX: 0, clientY: 100, pointerId: 1 });
    fireEvent.pointerMove(handle, { clientX: 0, clientY: 200, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientX: 0, clientY: 200, pointerId: 1 });

    // 1fr + 100px / 50 = 3fr
    expect(useGridStore.getState().rows[0].value).toBe(3);
  });
});

describe("Canvas — item drag-to-place", () => {
  // Give each mocked cell a 100x100 rect based on its data-row/data-col.
  function mockCellRects(container: HTMLElement) {
    container.querySelectorAll('[data-testid="grid-cell"]').forEach((cell) => {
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
    useGridStore.getState().addItem();
    const item = useGridStore.getState().items[0];
    const { container } = render(<Canvas />);
    mockCellRects(container);

    const itemEl = screen.getByTestId(`grid-item-${item.id}`);
    // Drag from cell (1,1) to cell (2,2): drop point (150,150).
    fireEvent.pointerDown(itemEl, { clientX: 50, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(itemEl, { clientX: 150, clientY: 150, pointerId: 1 });
    fireEvent.pointerUp(itemEl, { clientX: 150, clientY: 150, pointerId: 1 });

    const updated = useGridStore.getState().items[0];
    expect(updated.gridColumnStart).toBe(2);
    expect(updated.gridColumnEnd).toBe(3);
    expect(updated.gridRowStart).toBe(2);
    expect(updated.gridRowEnd).toBe(3);
  });

  it("shows a drag preview while dragging", () => {
    useGridStore.getState().addItem();
    const item = useGridStore.getState().items[0];
    const { container } = render(<Canvas />);
    mockCellRects(container);

    const itemEl = screen.getByTestId(`grid-item-${item.id}`);
    fireEvent.pointerDown(itemEl, { clientX: 50, clientY: 50, pointerId: 1 });
    fireEvent.pointerMove(itemEl, { clientX: 150, clientY: 150, pointerId: 1 });

    expect(screen.getByTestId("drag-preview")).toBeInTheDocument();
  });
});

describe("Canvas — drag cancel and guards", () => {
  function mockCellRects(container: HTMLElement) {
    container.querySelectorAll('[data-testid="grid-cell"]').forEach((cell) => {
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
    useGridStore.getState().addItem();
    const item = useGridStore.getState().items[0];
    const { container } = render(<Canvas />);
    mockCellRects(container);
    const itemEl = screen.getByTestId(`grid-item-${item.id}`);
    return { item, itemEl };
  }

  function expectAtOrigin() {
    const after = useGridStore.getState().items[0];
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
    const colId = useGridStore.getState().columns[0].id;
    const { container } = render(<Canvas />);
    const handle = container.querySelector(
      `[data-testid="col-resize-${colId}"]`,
    ) as HTMLElement;

    fireEvent.pointerDown(handle, {
      clientX: 100,
      clientY: 0,
      pointerId: 1,
      button: 0,
    });
    fireEvent.pointerMove(handle, { clientX: 150, clientY: 0, pointerId: 1 });
    expect(useGridStore.getState().columns[0].value).toBe(2);

    fireEvent.pointerCancel(handle, { pointerId: 1 });
    expect(useGridStore.getState().columns[0].value).toBe(1);

    fireEvent.pointerMove(handle, { clientX: 250, clientY: 0, pointerId: 1 });
    expect(useGridStore.getState().columns[0].value).toBe(1);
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
    const rowId = useGridStore.getState().rows[0].id;
    const { container } = render(<Canvas />);
    const handle = container.querySelector(
      `[data-testid="row-resize-${rowId}"]`,
    ) as HTMLElement;

    fireEvent.pointerDown(handle, {
      clientX: 0,
      clientY: 100,
      pointerId: 1,
      button: 0,
    });
    fireEvent.pointerMove(handle, { clientX: 0, clientY: 200, pointerId: 1 });
    expect(useGridStore.getState().rows[0].value).toBe(3);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(useGridStore.getState().rows[0].value).toBe(1);

    fireEvent.pointerMove(handle, { clientX: 0, clientY: 300, pointerId: 1 });
    expect(useGridStore.getState().rows[0].value).toBe(1);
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
    const colId = useGridStore.getState().columns[0].id;
    const { container } = render(<Canvas />);
    const handle = container.querySelector(
      `[data-testid="col-resize-${colId}"]`,
    ) as HTMLElement;

    fireEvent.pointerDown(handle, {
      clientX: 100,
      clientY: 0,
      pointerId: 1,
      button: 2,
    });
    fireEvent.pointerMove(handle, { clientX: 150, clientY: 0, pointerId: 1 });
    expect(useGridStore.getState().columns[0].value).toBe(1);
  });

  it("clicking an item selects it exactly once", () => {
    const original = useGridStore.getState().selectItem;
    const spy = vi.fn(original);
    useGridStore.setState({ selectItem: spy });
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
      expect(useGridStore.getState().selectedItemId).toBe(item.id);
    } finally {
      useGridStore.setState({ selectItem: original });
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
    useGridStore.getState().reset();
    useGridStore.temporal.getState().clear();
    vi.advanceTimersByTime(PAUSE_MS);
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  const steps = () => useGridStore.temporal.getState().pastStates.length;

  function columnHandle() {
    const colId = useGridStore.getState().columns[0].id;
    const { container } = render(<Canvas />);
    const handle = container.querySelector(
      `[data-testid="col-resize-${colId}"]`,
    ) as HTMLElement;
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
    expect(useGridStore.getState().columns[0].value).toBe(3);
    expect(steps()).toBe(before + 1);
  });

  it("a quick resize right after another edit is its own undo step", () => {
    const handle = columnHandle();
    act(() => useGridStore.getState().setGap({ row: 24 }));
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
    act(() => useGridStore.getState().undo());
    expect(useGridStore.getState().columns[0].value).toBe(1);
    expect(useGridStore.getState().gap.row).toBe(24);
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

    act(() => useGridStore.getState().setGap({ row: 24 }));

    expect(steps()).toBe(before + 1);
  });

  it("one Undo after a resize returns the track to its starting size", () => {
    const handle = columnHandle();
    slowResize(handle);
    fireEvent.pointerUp(handle, { clientX: 200, clientY: 0, pointerId: 1 });

    act(() => useGridStore.getState().undo());
    expect(useGridStore.getState().columns[0].value).toBe(1);
  });

  it("Escape mid-resize leaves no undo step and the starting size", () => {
    const handle = columnHandle();
    const before = steps();

    slowResize(handle);
    fireEvent.keyDown(document, { key: "Escape" });

    expect(useGridStore.getState().columns[0].value).toBe(1);
    expect(steps()).toBe(before);
  });

  it("pointercancel mid-resize leaves no undo step and the starting size", () => {
    const handle = columnHandle();
    const before = steps();

    slowResize(handle);
    fireEvent.pointerCancel(handle, { pointerId: 1 });

    expect(useGridStore.getState().columns[0].value).toBe(1);
    expect(steps()).toBe(before);
  });

  it("a resize that ends at its starting size records no undo step", () => {
    const handle = columnHandle();
    const before = steps();

    slowResize(handle);
    vi.advanceTimersByTime(PAUSE_MS);
    fireEvent.pointerMove(handle, { clientX: 100, clientY: 0, pointerId: 1 });
    fireEvent.pointerUp(handle, { clientX: 100, clientY: 0, pointerId: 1 });

    expect(useGridStore.getState().columns[0].value).toBe(1);
    expect(steps()).toBe(before);
  });

  it("undo tracking still works after unmounting mid-resize", () => {
    const handle = columnHandle();
    slowResize(handle);
    cleanup();

    expect(useGridStore.getState().columns[0].value).toBe(1);
    const before = steps();
    vi.advanceTimersByTime(PAUSE_MS);
    useGridStore.getState().addColumn();
    expect(steps()).toBe(before + 1);
  });

  it("a second pointer on another handle cannot start a resize mid-drag", () => {
    const [a, b] = useGridStore.getState().columns;
    const { container } = render(<Canvas />);
    const handleA = container.querySelector(
      `[data-testid="col-resize-${a.id}"]`,
    ) as HTMLElement;
    const handleB = container.querySelector(
      `[data-testid="col-resize-${b.id}"]`,
    ) as HTMLElement;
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

    expect(useGridStore.getState().columns[0].value).toBe(2);
    expect(useGridStore.getState().columns[1].value).toBe(b.value);
    expect(steps()).toBe(before + 1);
  });
});
