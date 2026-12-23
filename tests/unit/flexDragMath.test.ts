import { describe, it, expect } from "vitest";
import { findDropIndex, type ItemRect } from "../../src/lib/flexDragMath";

const rect = (
  index: number,
  left: number,
  right: number,
  top = 0,
  bottom = 50,
): ItemRect => ({ index, left, right, top, bottom });

describe("findDropIndex", () => {
  const adjacent = [rect(0, 0, 100), rect(1, 100, 200)];

  it("returns the index of the rect containing the point", () => {
    expect(findDropIndex(adjacent, 150, 25)).toBe(1);
  });

  it("gives a shared edge to the right-hand rect", () => {
    expect(findDropIndex(adjacent, 100, 25)).toBe(1);
  });

  it("includes the left and top edges", () => {
    expect(findDropIndex(adjacent, 0, 0)).toBe(0);
  });

  it("excludes the right and bottom edges", () => {
    expect(findDropIndex(adjacent, 200, 25)).toBeNull();
    expect(findDropIndex(adjacent, 50, 50)).toBeNull();
  });

  it("returns null for a point in a gap between rects", () => {
    const gapped = [rect(0, 0, 100), rect(1, 116, 216)];
    expect(findDropIndex(gapped, 108, 25)).toBeNull();
  });

  it("returns null for an empty array", () => {
    expect(findDropIndex([], 10, 10)).toBeNull();
  });

  it("uses on-screen positions, not array order (row-reverse)", () => {
    const reversed = [rect(0, 200, 300), rect(1, 0, 100)];
    expect(findDropIndex(reversed, 50, 25)).toBe(1);
  });

  it("returns the item on the second line of a wrapped layout", () => {
    const wrapped = [rect(0, 0, 100), rect(1, 0, 100, 60, 110)];
    expect(findDropIndex(wrapped, 50, 80)).toBe(1);
  });
});
