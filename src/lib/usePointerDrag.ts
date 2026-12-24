import { useCallback, useEffect, useRef, useState } from "react";

// Public types: the callbacks a caller passes in, and what the hook returns.
export interface PointerDragCallbacks<T> {
  /** The drag has started; the pointer is captured. */
  onStart?: (data: T, e: React.PointerEvent) => void;
  /** The pointer moved during the drag. `data` may be mutated to carry state. */
  onMove: (data: T, e: React.PointerEvent) => void;
  /** The pointer was released: commit the drag. */
  onDrop: (data: T, e: React.PointerEvent) => void;
  /**
   * The drag was abandoned (pointercancel, Escape or unmount): undo any
   * preview and commit nothing.
   */
  onCancel?: (data: T) => void;
}

export interface PointerDrag<T> {
  /**
   * Builds a pointerdown handler. `data` (or the value the factory returns for
   * the event) is passed to every callback; a factory returning `null` leaves
   * the press alone, so no drag starts.
   */
  onPointerDown: (
    data: T | ((e: React.PointerEvent) => T | null),
  ) => (e: React.PointerEvent) => void;
  onPointerMove: (e: React.PointerEvent) => void;
  onPointerUp: (e: React.PointerEvent) => void;
  onPointerCancel: (e: React.PointerEvent) => void;
  /**
   * Capture lost without a pointerup (e.g. the browser took the pointer for a
   * gesture): cancel. If the handle element is removed from the document, the
   * browser fires lostpointercapture on the document instead, so this handler
   * does not run. The drag then stays active until Escape, the component
   * unmounting, or the next pointerup on a handle that uses this hook.
   */
  onLostPointerCapture: (e: React.PointerEvent) => void;
  /** The four handlers after pointerdown, grouped to spread onto an element. */
  moveHandlers: {
    onPointerMove: (e: React.PointerEvent) => void;
    onPointerUp: (e: React.PointerEvent) => void;
    onPointerCancel: (e: React.PointerEvent) => void;
    onLostPointerCapture: (e: React.PointerEvent) => void;
  };
  /** Abandon the drag in progress, as Escape does. */
  cancel: () => void;
  isDragging: boolean;
}

interface Active<T> {
  data: T;
  element: Element;
  pointerId: number;
}

/** How many drags are in progress, across every component using the hook. */
let activeDrags = 0;

/**
 * True while any pointer drag is in progress. A window keydown listener
 * registered before the drag started runs before the drag's own Escape
 * listener, so it cannot rely on `defaultPrevented` alone.
 */
export function isPointerDragActive(): boolean {
  return activeDrags > 0;
}

// Pointer capture helpers that tolerate environments without it.
function capture(element: Element, pointerId: number) {
  try {
    element.setPointerCapture?.(pointerId);
  } catch {
    // Pointer capture unsupported (e.g. jsdom) — safe to ignore.
  }
}

function release(element: Element, pointerId: number) {
  try {
    element.releasePointerCapture?.(pointerId);
  } catch {
    // Already released, or unsupported — safe to ignore.
  }
}

/**
 * Pointer-event drag lifecycle shared by the canvases: primary button only,
 * one pointer at a time (others are ignored until the drag ends),
 * pointer capture for the whole drag, and one way to abandon it — pointercancel,
 * Escape (a keydown listener that exists only while a drag is active), lost
 * pointer capture or unmounting. Every way of ending releases the capture.
 */
export function usePointerDrag<T>(
  callbacks: PointerDragCallbacks<T>,
): PointerDrag<T> {
  // The drag in progress (a ref, read by the handlers) and a flag for rendering.
  const active = useRef<Active<T> | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  // Always call the latest callbacks, which close over the latest render.
  const latest = useRef(callbacks);
  useEffect(() => {
    latest.current = callbacks;
  });

  /** Clear the active drag, release its capture, and return it. */
  const finish = useCallback((unmounting = false): Active<T> | null => {
    const current = active.current;
    if (!current) return null;
    active.current = null;
    activeDrags -= 1;
    release(current.element, current.pointerId);
    if (!unmounting) setIsDragging(false);
    return current;
  }, []);

  // Abandon the drag and tell the caller.
  const cancel = useCallback(() => {
    const ended = finish();
    if (ended) latest.current.onCancel?.(ended.data);
  }, [finish]);

  // Escape abandons the drag. Listening on window also catches keydowns
  // dispatched on document, which bubble up to it. The drag claims the key
  // (preventDefault), so other Escape handlers can tell it was used.
  useEffect(() => {
    if (!isDragging) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape") return;
      e.preventDefault();
      cancel();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isDragging, cancel]);

  // Unmounting mid-drag abandons it, so a paused undo history or a preview
  // is never left behind.
  useEffect(
    () => () => {
      const ended = finish(true);
      if (ended) latest.current.onCancel?.(ended.data);
    },
    [finish],
  );

  // Start a drag: check the press, capture the pointer, call onStart.
  const onPointerDown = useCallback(
    (data: T | ((e: React.PointerEvent) => T | null)) =>
      (e: React.PointerEvent) => {
        // Only the primary button drags; right-click opens the context menu.
        if (e.button !== 0) return;
        // One drag at a time: a second pointer cannot start another.
        if (active.current) return;
        const value =
          typeof data === "function"
            ? (data as (e: React.PointerEvent) => T | null)(e)
            : data;
        if (value === null) return;
        const element = e.currentTarget;
        active.current = { data: value, element, pointerId: e.pointerId };
        activeDrags += 1;
        setIsDragging(true);
        capture(element, e.pointerId);
        latest.current.onStart?.(value, e);
      },
    [],
  );

  /** True when `e` comes from the pointer driving the active drag. */
  const isActivePointer = (e: React.PointerEvent) =>
    active.current?.pointerId === e.pointerId;

  // Move, drop and cancel, each only for the pointer that started the drag.
  const onPointerMove = useCallback((e: React.PointerEvent) => {
    const current = active.current;
    if (current && isActivePointer(e)) latest.current.onMove(current.data, e);
  }, []);

  const onPointerUp = useCallback(
    (e: React.PointerEvent) => {
      if (!isActivePointer(e)) return;
      const ended = finish();
      if (ended) latest.current.onDrop(ended.data, e);
    },
    [finish],
  );

  const onPointerCancel = useCallback(
    (e: React.PointerEvent) => {
      if (isActivePointer(e)) cancel();
    },
    [cancel],
  );

  return {
    onPointerDown,
    onPointerMove,
    onPointerUp,
    onPointerCancel,
    onLostPointerCapture: onPointerCancel,
    moveHandlers: {
      onPointerMove,
      onPointerUp,
      onPointerCancel,
      onLostPointerCapture: onPointerCancel,
    },
    cancel,
    isDragging,
  };
}

/** A double-click this soon after a drop that moved an item is ignored. */
const DROP_DOUBLE_CLICK_GUARD_MS = 400;

/**
 * Stops the clicks of a drag-and-drop from reading as a double-click that
 * enters the item. Call `markMoved()` when a drop moves an item;
 * `recentlyMoved()` is true for a short while afterwards.
 */
export function useDropClickGuard() {
  const lastMoveDrop = useRef(0);
  return {
    markMoved: () => {
      lastMoveDrop.current = Date.now();
    },
    recentlyMoved: () =>
      Date.now() - lastMoveDrop.current < DROP_DOUBLE_CLICK_GUARD_MS,
  };
}
