import { describe, it, expect, beforeEach, afterEach, vi } from "vitest";
import {
  createUndoGrouping,
  sameIgnoringIds,
} from "../../src/lib/undoGrouping";

// Rules: changes less than 500ms apart are one undo step, recorded with the
// state from before the first change; breakGroup() forces a new step.

describe("createUndoGrouping", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-23T12:00:00Z"));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  function setup() {
    const grouping = createUndoGrouping();
    const record = vi.fn<(state: string, replace?: boolean) => void>();
    const change = grouping.handleSet(record);
    const recorded = () => record.mock.calls.map(([state]) => state);
    return { grouping, record, change, recorded };
  }

  it("records the first change with all of its arguments", () => {
    const { record, change } = setup();
    change("before", true);
    expect(record.mock.calls).toEqual([["before", true]]);
  });

  it("merges changes less than 500ms apart into one record", () => {
    const { change, recorded } = setup();
    change("a");
    vi.advanceTimersByTime(100);
    change("b");
    vi.advanceTimersByTime(499);
    change("c");
    expect(recorded()).toEqual(["a"]);
  });

  // Each gap is measured from the previous change, not from the first one.
  it("keeps a long burst as one step while no gap reaches 500ms", () => {
    const { change, recorded } = setup();
    for (let i = 0; i < 10; i++) {
      change(`s${i}`);
      vi.advanceTimersByTime(400);
    }
    expect(recorded()).toEqual(["s0"]);
  });

  it.each([
    [499, ["a"]],
    [500, ["a", "b"]],
    [501, ["a", "b"]],
  ])("treats a gap of %ims as %j", (gap, expected) => {
    const { change, recorded } = setup();
    change("a");
    vi.advanceTimersByTime(gap);
    change("b");
    expect(recorded()).toEqual(expected);
  });

  it("starts a new step after breakGroup, even with no time passed", () => {
    const { grouping, change, recorded } = setup();
    change("a");
    grouping.breakGroup();
    change("b");
    change("c");
    expect(recorded()).toEqual(["a", "b"]);
  });

  it("records nothing by calling breakGroup alone", () => {
    const { grouping, record } = setup();
    grouping.breakGroup();
    grouping.breakGroup();
    expect(record).not.toHaveBeenCalled();
  });

  it("keeps separate groupings independent", () => {
    const first = setup();
    const second = setup();
    first.change("a");
    second.change("b");
    expect(second.recorded()).toEqual(["b"]);
  });
});

describe("sameIgnoringIds", () => {
  const layout = (id: string, value = 1) => ({
    columns: [{ id, value, unit: "fr" }],
    items: [{ id: `${id}-item`, label: "A" }],
  });

  it("is true when only nested ids differ", () => {
    expect(sameIgnoringIds(layout("x"), layout("y"))).toBe(true);
  });

  it("is false when a value differs", () => {
    expect(sameIgnoringIds(layout("x", 1), layout("x", 2))).toBe(false);
  });

  it("is false when a list has an extra entry", () => {
    expect(sameIgnoringIds([{ id: "1" }], [{ id: "1" }, { id: "2" }])).toBe(
      false,
    );
  });

  it("is false when list order differs", () => {
    const a = { id: "1", label: "A" };
    const b = { id: "2", label: "B" };
    expect(sameIgnoringIds([a, b], [b, a])).toBe(false);
  });

  // Only `id` is generated; other fields ending in "Id" are part of the layout.
  it("compares fields other than id, such as selectedItemId", () => {
    expect(
      sameIgnoringIds({ selectedItemId: "1" }, { selectedItemId: "2" }),
    ).toBe(false);
  });

  it("treats an unset optional field like a missing one", () => {
    expect(sameIgnoringIds({ a: 1, alignSelf: undefined }, { a: 1 })).toBe(
      true,
    );
  });

  it("handles null and empty values", () => {
    expect(sameIgnoringIds(null, null)).toBe(true);
    expect(sameIgnoringIds([], [])).toBe(true);
    expect(sameIgnoringIds(null, {})).toBe(false);
    expect(sameIgnoringIds([], {})).toBe(false);
  });
});
