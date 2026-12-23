/** Changes closer together than this become one undo step (e.g. typing "250"). */
export const UNDO_GROUP_MS = 500;

/**
 * Groups quick successive changes into one undo step, for zundo's `handleSet`
 * option. zundo calls the wrapped setter only for real changes (after its
 * `equality` check), with the state from before the change. The first change
 * in a burst is recorded; changes within UNDO_GROUP_MS of the previous one are
 * not, so a single undo returns to before the whole burst.
 *
 * Call `breakGroup()` around actions that must always be their own step
 * (Reset, loading a preset) and after undo/redo.
 */
export function createUndoGrouping() {
  let lastChange = -Infinity;
  return {
    handleSet<A extends unknown[]>(record: (...args: A) => void) {
      return (...args: A) => {
        const now = Date.now();
        if (now - lastChange >= UNDO_GROUP_MS) record(...args);
        lastChange = now;
      };
    },
    breakGroup() {
      lastChange = -Infinity;
    },
  };
}

/** True when two layouts are the same apart from generated `id` fields. */
export function sameIgnoringIds(a: unknown, b: unknown): boolean {
  const withoutIds = (value: unknown) =>
    JSON.stringify(value, (key, v: unknown) => (key === "id" ? undefined : v));
  return withoutIds(a) === withoutIds(b);
}
