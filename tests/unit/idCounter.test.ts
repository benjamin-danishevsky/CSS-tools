import { describe, it, expect } from "vitest";
import { maxIdNumber } from "../../src/lib/idCounter";

describe("maxIdNumber", () => {
  it("returns the highest number among ids with the prefix", () => {
    expect(
      maxIdNumber(["track-2", "track-10", "item-99", "track-x"], "track-"),
    ).toBe(10);
  });

  it("returns 0 for an empty list", () => {
    expect(maxIdNumber([], "track-")).toBe(0);
  });

  it("requires the prefix to match from the start", () => {
    expect(maxIdNumber(["flex-item-3"], "item-")).toBe(0);
  });
});
