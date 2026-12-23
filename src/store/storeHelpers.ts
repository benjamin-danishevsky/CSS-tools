/**
 * Setup shared by the grid and flex stores, which both wrap `persist` in zundo's
 * `temporal`: the temporal options, undo/redo actions, Reset/preset replacement
 * and the post-creation clean-up.
 *
 * These are small helpers rather than a store factory: the persist + temporal
 * mutator generics make a generic `create` wrapper hard to type, and each store
 * still owns its own state, validation and persist config.
 */
import { shallow } from "zustand/shallow";
import type { ZundoOptions } from "zundo";
import type { createUndoGrouping } from "../lib/undoGrouping";
import { sameIgnoringIds } from "../lib/undoGrouping";

export type UndoGrouping = ReturnType<typeof createUndoGrouping>;

/** The parts of zundo's temporal store that the helpers use. */
export interface TemporalControls {
  undo: () => void;
  redo: () => void;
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
 * zundo options shared by both stores. `pick` selects the undoable fields: the
 * layout, without the transient selection or the (stable) action functions.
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

/**
 * `undo` and `redo` store actions. `getStore` is called lazily, at action time,
 * because the actions are built while the store itself is being created.
 * After each step the undo group is broken (the next edit is its own step) and
 * the result is saved.
 */
export function makeHistoryActions(
  getStore: () => UndoableStore,
  grouping: UndoGrouping,
): { undo: () => void; redo: () => void } {
  const step = (direction: "undo" | "redo") => () => {
    const store = getStore();
    store.temporal.getState()[direction]();
    grouping.breakGroup();
    saveLayout(store);
  };
  return { undo: step("undo"), redo: step("redo") };
}

/**
 * Builds the Reset / load-preset action body: replacing the layout is always its
 * own undo step, and no step at all (just clear the selection) when the layout
 * already matches, apart from generated ids.
 */
export function makeReplaceLayout<S extends { selectedItemId: string | null }>(
  set: (partial: Partial<S>) => void,
  get: () => S,
  pick: (state: S) => unknown,
  grouping: UndoGrouping,
): (next: S) => void {
  return (next) => {
    if (sameIgnoringIds(pick(get()), pick(next))) {
      set({ selectedItemId: null } as Partial<S>);
      grouping.breakGroup();
      return;
    }
    grouping.breakGroup();
    set(next);
    grouping.breakGroup();
  };
}

/** Run once, right after the store is created. */
export function finishInit(store: UndoableStore, grouping: UndoGrouping): void {
  // Restoring a saved layout must not be an undo step.
  store.temporal.getState().clear();
  // Nor does it start an undo group: the first real edit is always recorded.
  grouping.breakGroup();
}
