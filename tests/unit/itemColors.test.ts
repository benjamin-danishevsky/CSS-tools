import { describe, it, expect } from "vitest";
import { ITEM_COLORS, paletteColor } from "../../src/lib/itemColors";

describe("paletteColor", () => {
  it("gives the palette colours in order", () => {
    expect(paletteColor(0)).toBe(ITEM_COLORS[0]);
    expect(paletteColor(ITEM_COLORS.length - 1)).toBe(ITEM_COLORS.at(-1));
  });

  it("wraps round after the last colour", () => {
    expect(paletteColor(ITEM_COLORS.length)).toBe(ITEM_COLORS[0]);
    expect(paletteColor(ITEM_COLORS.length * 2 + 3)).toBe(ITEM_COLORS[3]);
  });
});
