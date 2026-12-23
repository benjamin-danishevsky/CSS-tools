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

    it.each([
      ["a word", "abc"],
      ["a negative px size", "-5px"],
      ["a negative fr size", "-1fr"],
      ["an unsupported unit", "10em"],
      ["a number without a unit", "100"],
      ["a unit without a number", "px"],
      ["a non-finite number", "Infinityfr"],
      ["NaN", "NaNpx"],
      ["two decimal points", "1..5fr"],
      ["a trailing decimal point", "5.fr"],
      ["a trailing comma", "1fr,"],
      ["minmax(), which is out of scope", "minmax(100px,1fr)"],
      ["a CSS injection attempt", "1fr;}"],
    ])("falls back to 1fr for %s", (_case, token) => {
      expect(parseTrackString(token)).toEqual([
        { id: "t-1", value: 1, unit: "fr" },
      ]);
    });

    it("replaces only the bad token and keeps its neighbours", () => {
      const result = parseTrackString("200px -5px auto");
      expect(result.map(trackToString)).toEqual(["200px", "1fr", "auto"]);
    });

    // Zero is a valid size in CSS (`<flex [0,∞]>`, `<length [0,∞]>`), so it
    // is kept rather than replaced.
    it.each(["0fr", "0px", "0%"])("keeps the zero size %s", (token) => {
      expect(parseTrackString(token).map(trackToString)).toEqual([token]);
    });

    it("returns an empty array for tabs and newlines only", () => {
      expect(parseTrackString("\t\n ")).toEqual([]);
    });

    it("splits on tabs and newlines", () => {
      const result = parseTrackString("1fr\t200px\nauto");
      expect(result.map(trackToString)).toEqual(["1fr", "200px", "auto"]);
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
