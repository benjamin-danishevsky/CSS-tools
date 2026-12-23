import { describe, it, expect } from "vitest";
import {
  parseTrackString as parseWithIds,
  trackToString,
} from "../../src/lib/gridParser";

/** A fresh id factory: "t-1", "t-2", ... */
function counter(prefix = "t-") {
  let n = 0;
  return () => `${prefix}${++n}`;
}

const parseTrackString = (input: string) => parseWithIds(input, counter());

describe("gridParser", () => {
  describe("parseTrackString", () => {
    it("parses a single fr value", () => {
      const result = parseTrackString("1fr");
      expect(result).toHaveLength(1);
      expect(result[0]).toMatchObject({ value: 1, unit: "fr" });
    });

    it("parses multiple mixed values", () => {
      const result = parseTrackString("1fr 200px auto");
      expect(result).toHaveLength(3);
      expect(result[0]).toMatchObject({ value: 1, unit: "fr" });
      expect(result[1]).toMatchObject({ value: 200, unit: "px" });
      expect(result[2]).toMatchObject({ value: 0, unit: "auto" });
    });

    it("parses percentage values", () => {
      const result = parseTrackString("50% 1fr");
      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({ value: 50, unit: "%" });
      expect(result[1]).toMatchObject({ value: 1, unit: "fr" });
    });

    it("parses fractional fr values", () => {
      const result = parseTrackString("1.5fr 2fr");
      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({ value: 1.5, unit: "fr" });
      expect(result[1]).toMatchObject({ value: 2, unit: "fr" });
    });

    it("handles extra whitespace", () => {
      const result = parseTrackString("  1fr   200px  ");
      expect(result).toHaveLength(2);
      expect(result[0]).toMatchObject({ value: 1, unit: "fr" });
      expect(result[1]).toMatchObject({ value: 200, unit: "px" });
    });

    it("returns empty array for empty string", () => {
      expect(parseTrackString("")).toHaveLength(0);
      expect(parseTrackString("   ")).toHaveLength(0);
    });

    it("falls back to 1fr for unknown units and a number before auto", () => {
      const result = parseTrackString("10em 5auto 3PX");
      expect(result.map(({ value, unit }) => ({ value, unit }))).toEqual([
        { value: 1, unit: "fr" },
        { value: 1, unit: "fr" },
        { value: 1, unit: "fr" },
      ]);
    });

    it("takes each track's id from the factory, in order", () => {
      const result = parseWithIds("1fr 200px auto", counter("col-"));
      expect(result.map((t) => t.id)).toEqual(["col-1", "col-2", "col-3"]);
    });

    it("does not call the factory for an empty string", () => {
      let calls = 0;
      parseWithIds("  ", () => `x-${++calls}`);
      expect(calls).toBe(0);
    });

    it("assigns unique ids to each track", () => {
      const result = parseTrackString("1fr 2fr 3fr");
      const ids = result.map((t) => t.id);
      expect(new Set(ids).size).toBe(3);
    });
  });

  describe("trackToString", () => {
    it("converts fr track to string", () => {
      expect(trackToString({ id: "1", value: 2, unit: "fr" })).toBe("2fr");
    });

    it("converts px track to string", () => {
      expect(trackToString({ id: "1", value: 200, unit: "px" })).toBe("200px");
    });

    it("converts percentage track to string", () => {
      expect(trackToString({ id: "1", value: 50, unit: "%" })).toBe("50%");
    });

    it("converts auto track to string", () => {
      expect(trackToString({ id: "1", value: 0, unit: "auto" })).toBe("auto");
    });

    it("handles fractional values", () => {
      expect(trackToString({ id: "1", value: 1.5, unit: "fr" })).toBe("1.5fr");
    });
  });
});
