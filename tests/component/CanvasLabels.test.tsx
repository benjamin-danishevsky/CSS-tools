import { describe, it, expect } from "vitest";
import { render, screen, act } from "@testing-library/react";
import Canvas from "../../src/components/Canvas/Canvas";
import { useGridStore } from "../../src/store/gridStore";

describe("Canvas — track size labels", () => {
  it("renders a size label for each column", () => {
    render(<Canvas />);
    const labels = screen.getAllByTitle(/^Column: /);
    expect(labels).toHaveLength(3);
    labels.forEach((l) => expect(l.textContent).toBe("1fr"));
  });

  it("renders a size label for each row", () => {
    render(<Canvas />);
    const labels = screen.getAllByTitle(/^Row: /);
    expect(labels).toHaveLength(3);
    labels.forEach((l) => expect(l.textContent).toBe("1fr"));
  });

  it("updates the column label when its track changes", () => {
    const colId = useGridStore.getState().columns[0].id;
    render(<Canvas />);
    act(() => {
      useGridStore.getState().updateTrack("columns", colId, {
        value: 200,
        unit: "px",
      });
    });
    const [label] = screen.getAllByTitle(/^Column: /);
    expect(label.textContent).toBe("200px");
  });

  it("shows 'auto' for auto tracks", () => {
    const rowId = useGridStore.getState().rows[0].id;
    render(<Canvas />);
    act(() => {
      useGridStore.getState().updateTrack("rows", rowId, { unit: "auto" });
    });
    const [label] = screen.getAllByTitle(/^Row: /);
    expect(label.textContent).toBe("auto");
  });
});
