import { describe, it, expect } from "vitest";
import {
  AREA_NAME,
  keepIfSame,
  toLine,
  toLineSpan,
  toOrder,
  updateById,
} from "../../src/lib/layoutValues";

describe("toLineSpan", () => {
  it("swaps a reversed span", () => {
    expect(toLineSpan(3, 1)).toEqual([1, 3]);
  });

  it("clamps to line 1 and widens an empty span", () => {
    expect(toLineSpan(0, 0)).toEqual([1, 2]);
  });
});

describe("toLine", () => {
  it("falls back for a non-finite value", () => {
    expect(toLine(NaN, 4)).toBe(4);
  });

  it("rounds to an integer", () => {
    expect(toLine(2.6, 1)).toBe(3);
  });
});

describe("toOrder", () => {
  it("truncates toward zero", () => {
    expect(toOrder(-2.7)).toBe(-2);
  });

  it("normalises -0 to +0", () => {
    expect(Object.is(toOrder(-0), 0)).toBe(true);
  });

  it("returns 0 for a non-finite value", () => {
    expect(toOrder(Infinity)).toBe(0);
  });
});

describe("AREA_NAME", () => {
  it("accepts a name and the empty-cell dot", () => {
    expect(AREA_NAME.test("header")).toBe(true);
    expect(AREA_NAME.test(".")).toBe(true);
  });

  it("rejects a name starting with a digit", () => {
    expect(AREA_NAME.test("1abc")).toBe(false);
  });
});

describe("keepIfSame", () => {
  it("returns current when shallow-equal", () => {
    const current = { a: 1, b: 2 };
    expect(keepIfSame(current, { a: 1, b: 2 })).toBe(current);
  });

  it("returns next when a value differs", () => {
    const next = { a: 2 };
    expect(keepIfSame({ a: 1 }, next)).toBe(next);
  });
});

describe("updateById", () => {
  const list = [
    { id: "a", n: 1 },
    { id: "b", n: 2 },
  ];

  it("returns the same array for a no-op update", () => {
    expect(updateById(list, "a", (e) => ({ ...e }))).toBe(list);
  });

  it("returns the same array for a missing id", () => {
    expect(updateById(list, "z", (e) => ({ ...e, n: 9 }))).toBe(list);
  });

  it("replaces only the matching entry", () => {
    const result = updateById(list, "b", (e) => ({ ...e, n: 3 }));
    expect(result).toEqual([
      { id: "a", n: 1 },
      { id: "b", n: 3 },
    ]);
    expect(result[0]).toBe(list[0]);
    expect(list[1].n).toBe(2);
  });
});
