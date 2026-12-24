/**
 * Undo-history setup for the page stores, which wrap `persist` in zundo's
 * `temporal`: the temporal options, saving after undo/redo and the
 * post-creation clean-up.
 */
import { shallow } from "zustand/shallow";
import type { ZundoOptions } from "zundo";
import type { createUndoGrouping } from "../lib/undoGrouping";

export type UndoGrouping = ReturnType<typeof createUndoGrouping>;

/** The parts of zundo's temporal store that the helpers use. */
export interface TemporalControls {
  pause: () => void;
  resume: () => void;
  clear: () => void;
  isTracking: boolean;
}

/** The parts of a bound zustand + zundo store that the helpers use. */
export interface UndoableStore {
  // Method syntax so a store's overloaded `setState` is assignable.
  setState(partial: Record<string, never>): void;
  temporal: { getState: () => TemporalControls };
}

/** Undo history keeps at most this many steps. */
export const HISTORY_LIMIT = 50;

/**
 * zundo options shared by the page stores. `pick` selects the undoable
 * fields: the layout, without the transient selection or the (stable) action
 * functions.
 */
export function temporalOptions<S extends object, L>(
  pick: (state: S) => L,
  grouping: UndoGrouping,
): ZundoOptions<S, L> {
  return {
    limit: HISTORY_LIMIT,
    // The guard is for hydration: persist restores while the store is still
    // being created, when zundo sees no state yet. Without it persist swallows
    // a TypeError.
    partialize: (state) => state && pick(state),
    // zundo records every set() unless told nothing changed. `pick` keeps arrays
    // and objects by reference, so shallow comparison is enough.
    equality: shallow,
    handleSet: (record) => grouping.handleSet(record),
  };
}

/**
 * zundo's undo/redo bypass `persist`, so write the current state out
 * explicitly. Tracking is paused so that the write is not itself an undo step.
 */
export function saveLayout(store: UndoableStore): void {
  const { pause, resume, isTracking } = store.temporal.getState();
  pause();
  store.setState({});
  // Restore the previous state: a caller (e.g. a track resize) may have
  // paused tracking on purpose, and saving must not switch it back on.
  if (isTracking) resume();
}

/** Run once, right after the store is created. */
export function finishInit(store: UndoableStore, grouping: UndoGrouping): void {
  // Restoring a saved layout must not be an undo step.
  store.temporal.getState().clear();
  // Nor does it start an undo group: the first real edit is always recorded.
  grouping.breakGroup();
}
