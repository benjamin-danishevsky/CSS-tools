import { describe, it, expect } from "vitest";
import { contrastRatio, textColorOn } from "../../src/lib/textColor";
import { ITEM_COLORS } from "../../src/lib/itemColors";

describe("contrastRatio", () => {
  it("is 21 for black on white (the WCAG maximum)", () => {
    expect(contrastRatio("#000000", "#ffffff")).toBeCloseTo(21, 1);
  });

  it("is the same whichever colour is passed first", () => {
    expect(contrastRatio("#ffffff", "#777777")).toBeCloseTo(
      contrastRatio("#777777", "#ffffff"),
      5,
    );
  });

  it("matches the WCAG value for #777777 on white (4.48)", () => {
    expect(contrastRatio("#777777", "#ffffff")).toBeCloseTo(4.48, 2);
  });

  it("is 1 for identical colours", () => {
    expect(contrastRatio("#6c5ce7", "#6c5ce7")).toBeCloseTo(1, 5);
  });

  it("accepts 3-digit hex", () => {
    expect(contrastRatio("#000", "#fff")).toBeCloseTo(21, 1);
  });

  it("throws on a colour it cannot read", () => {
    expect(() => contrastRatio("red", "#fff")).toThrow();
  });
});

describe("textColorOn", () => {
  it("picks black on a light yellow item", () => {
    expect(textColorOn("#fdcb6e")).toBe("#000");
  });

  it("picks white on a dark purple item", () => {
    expect(textColorOn("#6c5ce7")).toBe("#fff");
  });

  it("falls back to white for a colour it cannot read", () => {
    expect(textColorOn("red")).toBe("#fff");
    expect(textColorOn("")).toBe("#fff");
  });

  it.each(ITEM_COLORS)("gives at least 4.5:1 on palette colour %s", (color) => {
    expect(contrastRatio(textColorOn(color), color)).toBeGreaterThanOrEqual(4.5);
  });
});
