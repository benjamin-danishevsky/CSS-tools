import { describe, it, expect, expectTypeOf } from "vitest";
import {
  hasUniqueIds,
  isOneOf,
  isRecord,
  isSize,
  toSize,
} from "../../src/lib/validate";

describe("isRecord", () => {
  it.each<[string, unknown]>([
    ["an object", { a: 1 }],
    ["an empty object", {}],
    ["an array (also an object)", []],
  ])("accepts %s", (_name, value) => {
    expect(isRecord(value)).toBe(true);
  });

  it.each<[string, unknown]>([
    ["null", null],
    ["undefined", undefined],
    ["a string", "layout"],
    ["a number", 1],
    ["a boolean", true],
  ])("rejects %s", (_name, value) => {
    expect(isRecord(value)).toBe(false);
  });

  it("narrows to a record of unknown values", () => {
    const value: unknown = { a: 1 };
    if (isRecord(value)) {
      expectTypeOf(value).toEqualTypeOf<Record<string, unknown>>();
    }
  });
});

describe("isSize", () => {
  it.each([0, 1, 1.5, 10_000])("accepts %s", (value) => {
    expect(isSize(value)).toBe(true);
  });

  it.each<[string, unknown]>([
    ["a negative number", -1],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["-Infinity", -Infinity],
    ["a numeric string", "1"],
    ["null", null],
    ["undefined", undefined],
  ])("rejects %s", (_name, value) => {
    expect(isSize(value)).toBe(false);
  });
});

describe("isOneOf", () => {
  const UNITS = ["fr", "px", "%"] as const;

  it("accepts a listed value", () => {
    expect(isOneOf("px", UNITS)).toBe(true);
    expect(isOneOf("%", UNITS)).toBe(true);
  });

  it.each<[string, unknown]>([
    ["an unlisted string", "em"],
    ["a different case", "PX"],
    ["an empty string", ""],
    ["a number", 1],
    ["null", null],
    ["undefined", undefined],
    ["an array holding a listed value", ["px"]],
  ])("rejects %s", (_name, value) => {
    expect(isOneOf(value, UNITS)).toBe(false);
  });

  it("rejects everything for an empty list", () => {
    expect(isOneOf("px", [])).toBe(false);
  });

  it("narrows to the union of the listed values", () => {
    const value: unknown = "fr";
    if (isOneOf(value, UNITS)) {
      expectTypeOf(value).toEqualTypeOf<"fr" | "px" | "%">();
    }
  });
});

describe("hasUniqueIds", () => {
  it("is true for an empty list", () => {
    expect(hasUniqueIds([])).toBe(true);
  });

  it("is true when every id differs", () => {
    expect(hasUniqueIds([{ id: "a" }, { id: "b" }, { id: "c" }])).toBe(true);
  });

  it("is false when two entries share an id", () => {
    expect(hasUniqueIds([{ id: "a" }, { id: "b" }, { id: "a" }])).toBe(false);
  });

  it("compares ids, not the other fields", () => {
    expect(
      hasUniqueIds([
        { id: "a", x: 1 },
        { id: "a", x: 2 },
      ]),
    ).toBe(false);
    expect(
      hasUniqueIds([
        { id: "a", x: 1 },
        { id: "b", x: 1 },
      ]),
    ).toBe(true);
  });

  it("does not throw on entries that are not records", () => {
    expect(() => hasUniqueIds([null, undefined, 1, "a"])).not.toThrow();
    expect(hasUniqueIds([null, 1])).toBe(true);
    expect(hasUniqueIds([null, null])).toBe(false);
  });
});

describe("toSize", () => {
  it.each([
    [0, 0],
    [1, 1],
    [2.5, 2.5],
    [400, 400],
  ])("keeps %s", (value, expected) => {
    expect(toSize(value)).toBe(expected);
  });

  it.each([
    ["a negative number", -5],
    ["a small negative fraction", -0.1],
    ["NaN", NaN],
    ["Infinity", Infinity],
    ["-Infinity", -Infinity],
  ])("turns %s into 0", (_name, value) => {
    expect(toSize(value)).toBe(0);
  });

  it("turns -0 into +0", () => {
    expect(Object.is(toSize(-0), 0)).toBe(true);
  });
});
