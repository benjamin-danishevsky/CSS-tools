import { describe, it, expect } from "vitest";
import { createIdSource, maxIdNumber } from "../../src/lib/idCounter";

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

describe("createIdSource", () => {
  it("counts items and tracks separately from 1", () => {
    const ids = createIdSource({ item: "item-", track: "track-" });
    expect(ids.item()).toBe("item-1");
    expect(ids.item()).toBe("item-2");
    expect(ids.track()).toBe("track-1");
  });

  it("createIdSource seeds past restored ids for both counters", () => {
    const ids = createIdSource({ item: "item-", track: "track-" });
    ids.seed(["item-4", "track-9", "flex-item-20"]);
    expect(ids.item()).toBe("item-5");
    expect(ids.track()).toBe("track-10");
  });

  it("never moves a counter backwards when seeded", () => {
    const ids = createIdSource({ item: "item-", track: "track-" });
    ids.seed(["item-7"]);
    ids.seed([]);
    expect(ids.item()).toBe("item-8");
  });
});
