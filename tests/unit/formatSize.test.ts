import { describe, it, expect } from "vitest";
import { sizeToCSS } from "../../src/lib/formatSize";
import { trackToString } from "../../src/lib/gridParser";
import type { TrackDefinition } from "../../src/types/grid";

describe("sizeToCSS", () => {
  it("joins value and unit for fr tracks", () => {
    expect(sizeToCSS({ value: 2, unit: "fr" })).toBe("2fr");
  });

  it("joins value and unit for px", () => {
    expect(sizeToCSS({ value: 200, unit: "px" })).toBe("200px");
  });

  it("joins value and unit for %", () => {
    expect(sizeToCSS({ value: 50, unit: "%" })).toBe("50%");
  });

  it("keeps decimals", () => {
    expect(sizeToCSS({ value: 1.5, unit: "fr" })).toBe("1.5fr");
  });

  it("writes zero with its unit", () => {
    expect(sizeToCSS({ value: 0, unit: "px" })).toBe("0px");
  });

  it("returns auto for unit auto and ignores the value", () => {
    expect(sizeToCSS({ value: 0, unit: "auto" })).toBe("auto");
    expect(sizeToCSS({ value: 42, unit: "auto" })).toBe("auto");
  });

  it("accepts a full TrackDefinition (extra id field)", () => {
    const track: TrackDefinition = { id: "c1", value: 3, unit: "fr" };
    expect(sizeToCSS(track)).toBe("3fr");
  });
});

describe("trackToString", () => {
  it("formats tracks the same way as sizeToCSS", () => {
    expect(trackToString({ id: "r1", value: 0, unit: "auto" })).toBe("auto");
    expect(trackToString({ id: "c1", value: 120, unit: "px" })).toBe("120px");
  });
});
