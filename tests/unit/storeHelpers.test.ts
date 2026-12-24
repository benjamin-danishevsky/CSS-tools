import { describe, it, expect, vi } from "vitest";
import {
  finishInit,
  HISTORY_LIMIT,
  saveLayout,
  temporalOptions,
} from "../../src/store/storeHelpers";
import type { UndoGrouping } from "../../src/store/storeHelpers";

/** A fake store that logs calls in order, to check sequencing. */
function fakeStore({ isTracking = true } = {}) {
  const log: string[] = [];
  const temporalState = {
    isTracking,
    undo: () => log.push("undo"),
    redo: () => log.push("redo"),
    pause: () => log.push("pause"),
    resume: () => log.push("resume"),
    clear: () => log.push("clear"),
  };
  const store = {
    setState: (partial: Record<string, never>) =>
      log.push(`setState ${JSON.stringify(partial)}`),
    temporal: { getState: () => temporalState },
  };
  const grouping: UndoGrouping = {
    handleSet: (record) => record,
    breakGroup: () => log.push("breakGroup"),
  };
  return { log, store, grouping };
}

describe("temporalOptions", () => {
  const { grouping } = fakeStore();
  const pick = (s: { a: number; b: number }) => ({ a: s.a });
  const options = temporalOptions(pick, grouping);

  it("keeps at most 50 steps", () => {
    expect(HISTORY_LIMIT).toBe(50);
    expect(options.limit).toBe(50);
  });

  it("partialize picks the layout fields", () => {
    expect(options.partialize?.({ a: 1, b: 2 })).toEqual({ a: 1 });
  });

  it("partialize tolerates the undefined state seen during hydration", () => {
    const partialize = options.partialize as (s: unknown) => unknown;
    expect(partialize(undefined)).toBeUndefined();
  });

  it("equality is shallow: same references are equal, new ones are not", () => {
    const items = [1, 2];
    expect(options.equality?.({ a: 1 }, { a: 1 })).toBe(true);
    expect(
      (options.equality as (x: object, y: object) => boolean)(
        { items },
        { items },
      ),
    ).toBe(true);
    expect(
      (options.equality as (x: object, y: object) => boolean)(
        { items },
        { items: [1, 2] },
      ),
    ).toBe(false);
  });

  it("handleSet delegates to the undo grouping", () => {
    const record = vi.fn();
    const handleSet = vi.fn(() => record);
    const opts = temporalOptions(pick, { handleSet, breakGroup: vi.fn() });
    const setState = vi.fn();
    expect(opts.handleSet?.(setState)).toBe(record);
    expect(handleSet).toHaveBeenCalledWith(setState);
  });
});

describe("saveLayout", () => {
  it("writes the state with tracking paused around it", () => {
    const { log, store } = fakeStore();
    saveLayout(store);
    expect(log).toEqual(["pause", "setState {}", "resume"]);
  });

  it("leaves tracking paused when it was already paused", () => {
    const { log, store } = fakeStore({ isTracking: false });
    saveLayout(store);
    expect(log).toEqual(["pause", "setState {}"]);
  });
});

describe("finishInit", () => {
  it("clears the history and breaks the undo group", () => {
    const { log, store, grouping } = fakeStore();
    finishInit(store, grouping);
    expect(log).toEqual(["clear", "breakGroup"]);
  });
});
