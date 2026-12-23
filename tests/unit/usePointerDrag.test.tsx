import { describe, it, expect, vi, afterEach } from "vitest";
import { render, screen, fireEvent } from "@testing-library/react";
import { usePointerDrag } from "../../src/lib/usePointerDrag";

interface Data {
  label: string;
}

function setup(options: { allow?: boolean } = {}) {
  const onStart = vi.fn();
  const onMove = vi.fn();
  const onDrop = vi.fn();
  const onCancel = vi.fn();

  function Harness() {
    const drag = usePointerDrag<Data>({ onStart, onMove, onDrop, onCancel });
    return (
      <div>
        <button
          type="button"
          onPointerDown={drag.onPointerDown(() =>
            options.allow === false ? null : { label: "box" },
          )}
          onPointerMove={drag.onPointerMove}
          onPointerUp={drag.onPointerUp}
          onPointerCancel={drag.onPointerCancel}
          onLostPointerCapture={drag.onLostPointerCapture}
        >
          Drag me
        </button>
        <output>{drag.isDragging ? "dragging" : "idle"}</output>
      </div>
    );
  }

  const utils = render(<Harness />);
  const handle = screen.getByRole("button", { name: "Drag me" });
  const status = () => screen.getByRole("status").textContent;
  return { ...utils, handle, status, onStart, onMove, onDrop, onCancel };
}

const primary = { button: 0, pointerId: 7, clientX: 10, clientY: 10 };

afterEach(() => {
  vi.restoreAllMocks();
});

describe("usePointerDrag", () => {
  it("ignores a right-button press", () => {
    const { handle, status, onStart, onMove, onDrop } = setup();
    fireEvent.pointerDown(handle, { ...primary, button: 2 });
    fireEvent.pointerMove(handle, primary);
    fireEvent.pointerUp(handle, primary);
    expect(onStart).not.toHaveBeenCalled();
    expect(onMove).not.toHaveBeenCalled();
    expect(onDrop).not.toHaveBeenCalled();
    expect(status()).toBe("idle");
  });

  it("does not start when the data factory returns null", () => {
    const { handle, status, onStart, onDrop } = setup({ allow: false });
    fireEvent.pointerDown(handle, primary);
    fireEvent.pointerUp(handle, primary);
    expect(onStart).not.toHaveBeenCalled();
    expect(onDrop).not.toHaveBeenCalled();
    expect(status()).toBe("idle");
  });

  it("captures the pointer on start and reports dragging", () => {
    const capture = vi.fn();
    const { handle, status, onStart } = setup();
    handle.setPointerCapture = capture;
    fireEvent.pointerDown(handle, primary);
    expect(capture).toHaveBeenCalledWith(7);
    expect(onStart).toHaveBeenCalledTimes(1);
    expect(onStart.mock.calls[0][0]).toEqual({ label: "box" });
    expect(status()).toBe("dragging");
  });

  it("move then drop calls onMove and onDrop once and releases capture", () => {
    const release = vi.fn();
    const { handle, status, onMove, onDrop, onCancel } = setup();
    handle.releasePointerCapture = release;
    fireEvent.pointerDown(handle, primary);
    fireEvent.pointerMove(handle, { ...primary, clientX: 30 });
    fireEvent.pointerUp(handle, { ...primary, clientX: 30 });
    // A stray second pointerup after the drag ended does nothing.
    fireEvent.pointerUp(handle, primary);

    expect(onMove).toHaveBeenCalledTimes(1);
    expect(onMove.mock.calls[0][0]).toEqual({ label: "box" });
    expect(onDrop).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
    expect(release).toHaveBeenCalledWith(7);
    expect(status()).toBe("idle");
  });

  it("ignores pointermove when no drag is active", () => {
    const { handle, onMove } = setup();
    fireEvent.pointerMove(handle, primary);
    expect(onMove).not.toHaveBeenCalled();
  });

  it("pointercancel calls onCancel, not onDrop, and releases capture", () => {
    const release = vi.fn();
    const { handle, status, onDrop, onCancel } = setup();
    handle.releasePointerCapture = release;
    fireEvent.pointerDown(handle, primary);
    fireEvent.pointerCancel(handle, primary);
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onCancel.mock.calls[0][0]).toEqual({ label: "box" });
    expect(onDrop).not.toHaveBeenCalled();
    expect(release).toHaveBeenCalledWith(7);
    expect(status()).toBe("idle");
  });

  it("Escape calls onCancel, releases capture and removes its listener", () => {
    const release = vi.fn();
    const remove = vi.spyOn(window, "removeEventListener");
    const { handle, status, onDrop, onCancel } = setup();
    handle.releasePointerCapture = release;
    fireEvent.pointerDown(handle, primary);
    fireEvent.keyDown(document, { key: "Escape" });

    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDrop).not.toHaveBeenCalled();
    expect(release).toHaveBeenCalledWith(7);
    expect(status()).toBe("idle");
    expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function));

    // The listener is gone: another Escape does nothing.
    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("other keys do not cancel the drag", () => {
    const { handle, status, onCancel } = setup();
    fireEvent.pointerDown(handle, primary);
    fireEvent.keyDown(document, { key: "Enter" });
    expect(onCancel).not.toHaveBeenCalled();
    expect(status()).toBe("dragging");
  });

  it("attaches the Escape listener only while a drag is active", () => {
    const add = vi.spyOn(window, "addEventListener");
    const { handle } = setup();
    const keydownAdds = () =>
      add.mock.calls.filter(([type]) => type === "keydown").length;
    expect(keydownAdds()).toBe(0);
    fireEvent.pointerDown(handle, primary);
    expect(keydownAdds()).toBe(1);
  });

  it("unmounting mid-drag removes the listener and cancels the drag", () => {
    const remove = vi.spyOn(window, "removeEventListener");
    const { handle, unmount, onCancel } = setup();
    fireEvent.pointerDown(handle, primary);
    unmount();
    expect(remove).toHaveBeenCalledWith("keydown", expect.any(Function));
    expect(onCancel).toHaveBeenCalledTimes(1);

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onCancel).toHaveBeenCalledTimes(1);
  });

  it("unmounting with no drag active does not call onCancel", () => {
    const { unmount, onCancel } = setup();
    unmount();
    expect(onCancel).not.toHaveBeenCalled();
  });

  it("ignores a second pointer while a drag is active", () => {
    const release = vi.fn();
    const { handle, onStart, onMove, onDrop } = setup();
    handle.releasePointerCapture = release;
    fireEvent.pointerDown(handle, primary);
    fireEvent.pointerDown(handle, { ...primary, pointerId: 8 });
    expect(onStart).toHaveBeenCalledTimes(1);

    // Moves and ups from the other pointer do not touch the drag.
    fireEvent.pointerMove(handle, { ...primary, pointerId: 8 });
    fireEvent.pointerUp(handle, { ...primary, pointerId: 8 });
    expect(onMove).not.toHaveBeenCalled();
    expect(onDrop).not.toHaveBeenCalled();

    fireEvent.pointerUp(handle, primary);
    expect(onDrop).toHaveBeenCalledTimes(1);
    expect(release).toHaveBeenCalledWith(7);
  });

  it("pointercancel from another pointer does not cancel the drag", () => {
    const { handle, status, onCancel } = setup();
    fireEvent.pointerDown(handle, primary);
    fireEvent.pointerCancel(handle, { ...primary, pointerId: 8 });
    expect(onCancel).not.toHaveBeenCalled();
    expect(status()).toBe("dragging");
  });

  it("losing pointer capture mid-drag cancels it", () => {
    const { handle, status, onCancel, onDrop } = setup();
    fireEvent.pointerDown(handle, primary);
    fireEvent.lostPointerCapture(handle, { pointerId: 7 });
    expect(onCancel).toHaveBeenCalledTimes(1);
    expect(onDrop).not.toHaveBeenCalled();
    expect(status()).toBe("idle");
  });

  it("lost capture after a drop does nothing", () => {
    const { handle, onCancel, onDrop } = setup();
    fireEvent.pointerDown(handle, primary);
    fireEvent.pointerUp(handle, primary);
    fireEvent.lostPointerCapture(handle, { pointerId: 7 });
    expect(onDrop).toHaveBeenCalledTimes(1);
    expect(onCancel).not.toHaveBeenCalled();
  });
});
