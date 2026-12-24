import { describe, it, expect, vi } from "vitest";
import {
  isFlexLayout,
  isGridLayout,
  loadPage,
  parseContainer,
  parseLegacyLayout,
} from "../../src/lib/layoutPersistence";
import type { Container } from "../../src/types/layout";

const track = (id: string) => ({ id, value: 1, unit: "fr" });

const gridItem = (id: string, extra: object = {}) => ({
  id,
  label: "Box",
  color: "#000000",
  gridColumnStart: 1,
  gridColumnEnd: 2,
  gridRowStart: 1,
  gridRowEnd: 2,
  ...extra,
});

const flexItem = (id: string, extra: object = {}) => ({
  id,
  label: "Kept",
  color: "#123456",
  grow: 1,
  shrink: 0,
  basis: { value: 50, unit: "%" },
  order: -2,
  ...extra,
});

function gridLayout() {
  return {
    columns: [track("track-1"), track("track-2"), track("track-3")],
    rows: [track("track-4"), track("track-5"), track("track-6")],
    gap: { row: 4, column: 4 },
    justifyItems: "center",
    alignItems: "stretch",
    justifyContent: "space-between",
    alignContent: "stretch",
    items: [gridItem("item-7")],
    gridTemplateAreas: null,
  };
}

function flexLayout() {
  return {
    direction: "column",
    wrap: "wrap",
    justifyContent: "center",
    alignItems: "baseline",
    alignContent: "space-between",
    gap: { row: 4, column: 12 },
    items: [flexItem("flex-item-7", { alignSelf: "center" })],
  };
}

/** A grid page whose first item holds `inner`. */
const pageWithInner = (inner: unknown) => ({
  kind: "grid",
  ...gridLayout(),
  items: [gridItem("a", { inner }), gridItem("b")],
});

const innerFlex = (extra: object = {}) => ({
  kind: "flex",
  ...flexLayout(),
  ...extra,
});

/** The same page as `pageWithInner`, after its inner has been dropped. */
const pageWithoutInner = () => ({
  kind: "grid",
  ...gridLayout(),
  items: [gridItem("a"), gridItem("b")],
});

const envelope = (state: unknown, version = 1) =>
  JSON.stringify({ state, version });

const defaultContainer = { kind: "flex", ...flexLayout() } as Container;
const def = () => defaultContainer;

describe("parseContainer inner containers", () => {
  it("loads a valid saved page with an inner container", () => {
    const page = pageWithInner(innerFlex());
    expect(parseContainer(page, "grid")).toStrictEqual(page);
  });

  it("drops an inner container nested deeper than one level", () => {
    const deep = innerFlex({
      items: [flexItem("flex-item-1", { inner: innerFlex({ items: [] }) })],
    });
    expect(parseContainer(pageWithInner(deep), "grid")).toStrictEqual(
      pageWithInner(innerFlex({ items: [flexItem("flex-item-1")] })),
    );
  });

  it("drops any inner when parsing at the maximum depth", () => {
    expect(parseContainer(pageWithInner(innerFlex()), "grid", 1)).toStrictEqual(
      pageWithoutInner(),
    );
  });

  it.each<[string, unknown]>([
    ["is not an object", "garbage"],
    ["is null", null],
    ["has wrong fields", innerFlex({ direction: "up" })],
    ["has a bad item", innerFlex({ items: [null] })],
  ])("drops an inner that %s but keeps its item", (_name, inner) => {
    expect(parseContainer(pageWithInner(inner), "grid")).toStrictEqual(
      pageWithoutInner(),
    );
  });

  it.each(["item-7", "b", "a", "track-1"])(
    "drops an inner whose id %s collides with root ids",
    (id) => {
      const page = {
        kind: "grid",
        ...gridLayout(),
        items: [
          gridItem("a", { inner: innerFlex({ items: [flexItem(id)] }) }),
          gridItem("b"),
          gridItem("item-7"),
        ],
      };
      expect(parseContainer(page, "grid")).toStrictEqual({
        ...page,
        items: [gridItem("a"), gridItem("b"), gridItem("item-7")],
      });
    },
  );

  it("drops the second of two inners that share ids", () => {
    const page = {
      kind: "grid",
      ...gridLayout(),
      items: [
        gridItem("a", { inner: innerFlex() }),
        gridItem("b", { inner: innerFlex() }),
      ],
    };
    expect(parseContainer(page, "grid")).toStrictEqual(
      pageWithInner(innerFlex()),
    );
  });

  it("drops an inner with an unknown kind", () => {
    const inner = innerFlex({ kind: "table" });
    expect(parseContainer(pageWithInner(inner), "grid")).toStrictEqual(
      pageWithoutInner(),
    );
  });

  it("repairs out-of-range numbers inside inner containers", () => {
    const inner = innerFlex({
      gap: { row: -4, column: null },
      items: [flexItem("flex-item-1", { grow: null, order: 1.5 })],
    });
    expect(parseContainer(pageWithInner(inner), "grid")).toStrictEqual(
      pageWithInner(
        innerFlex({
          gap: { row: 0, column: 0 },
          items: [flexItem("flex-item-1", { grow: 0, order: 1 })],
        }),
      ),
    );
  });

  it("repairs a grid inner inside a flex page", () => {
    const inner = {
      kind: "grid",
      ...gridLayout(),
      gap: { row: -4, column: 4 },
      items: [gridItem("item-7", { gridColumnStart: 3, gridColumnEnd: 1 })],
    };
    const page = innerFlex({ items: [flexItem("flex-item-1", { inner })] });
    const parsed = parseContainer(page, "flex");
    expect(parsed?.items[0].inner).toStrictEqual({
      ...inner,
      gap: { row: 0, column: 4 },
      items: [gridItem("item-7", { gridColumnStart: 1, gridColumnEnd: 3 })],
    });
  });
});

describe("parseContainer root", () => {
  it("rejects the whole page on one bad root item", () => {
    const page = { kind: "grid", ...gridLayout(), items: [gridItem("a"), {}] };
    expect(parseContainer(page, "grid")).toBeNull();
  });

  it("drops unknown container keys", () => {
    const page = { kind: "grid", ...gridLayout() };
    expect(
      parseContainer({ ...page, selectedItemId: "item-7", x: 1 }, "grid"),
    ).toStrictEqual(page);
  });

  it.each([
    ["grid", { kind: "flex", ...flexLayout() }],
    ["flex", { kind: "grid", ...gridLayout() }],
    ["grid", gridLayout()],
  ] as const)("rejects a root whose kind is not %s", (kind, value) => {
    expect(parseContainer(value, kind)).toBeNull();
  });

  it.each([
    ["reversed", 3, 1, 1, 3],
    ["equal", 2, 2, 2, 3],
    ["negative", -1, -1, 1, 2],
    ["zero-based", 0, 3, 1, 3],
  ])("repairs %s item lines", (_name, start, end, wantStart, wantEnd) => {
    const lines = (s: number, e: number) => ({
      gridColumnStart: s,
      gridColumnEnd: e,
      gridRowStart: s,
      gridRowEnd: e,
    });
    const page = { kind: "grid", ...gridLayout() };
    expect(
      parseContainer(
        { ...page, items: [gridItem("item-7", lines(start, end))] },
        "grid",
      ),
    ).toStrictEqual({
      ...page,
      items: [gridItem("item-7", lines(wantStart, wantEnd))],
    });
  });

  // JSON saves NaN and Infinity as null.
  it.each([
    ["negative", -4, -10],
    ["non-finite", null, null],
  ])("clamps %s gaps and track values to 0", (_name, gapRow, trackValue) => {
    const page = { kind: "grid", ...gridLayout() };
    const [first, ...others] = page.columns;
    expect(
      parseContainer(
        {
          ...page,
          gap: { row: gapRow, column: 4 },
          columns: [{ ...first, value: trackValue }, ...others],
        },
        "grid",
      ),
    ).toStrictEqual({
      ...page,
      gap: { row: 0, column: 4 },
      columns: [{ ...first, value: 0 }, ...others],
    });
  });

  it.each(["columns", "rows"] as const)(
    "keeps a layout with all %s removed",
    (axis) => {
      const page = { kind: "grid", ...gridLayout(), [axis]: [] };
      expect(parseContainer(page, "grid")).toStrictEqual(page);
    },
  );

  it("restores negative flex sizes as 0", () => {
    const page = { kind: "flex", ...flexLayout() };
    const item = flexItem("flex-item-7");
    expect(
      parseContainer(
        {
          ...page,
          gap: { row: -4, column: 12 },
          items: [
            {
              ...item,
              grow: -2,
              shrink: -1,
              basis: { value: -10, unit: "px" },
            },
          ],
        },
        "flex",
      ),
    ).toStrictEqual({
      ...page,
      gap: { row: 0, column: 12 },
      items: [{ ...item, grow: 0, shrink: 0, basis: { value: 0, unit: "px" } }],
    });
  });

  it("restores non-finite flex numbers as 0", () => {
    const page = {
      kind: "flex",
      ...flexLayout(),
      items: [flexItem("flex-item-7", { grow: Infinity, order: -Infinity })],
    };
    expect(parseContainer(page, "flex")?.items[0]).toMatchObject({
      grow: 0,
      order: 0,
    });
  });

  it("rejects a wrong type rather than repairing it", () => {
    const page = {
      kind: "flex",
      ...flexLayout(),
      items: [flexItem("flex-item-7", { grow: "2" })],
    };
    expect(parseContainer(page, "flex")).toBeNull();
  });
});

describe("parseLegacyLayout", () => {
  it("converts a legacy layout with no inner containers", () => {
    const parsed = parseLegacyLayout(envelope(flexLayout()), "flex");
    expect(parsed).toStrictEqual({ kind: "flex", ...flexLayout() });
    expect(parsed?.items.every((item) => !("inner" in item))).toBe(true);
  });

  it("reads a layout saved under an older version", () => {
    expect(parseLegacyLayout(envelope(gridLayout(), 0), "grid")).toStrictEqual({
      kind: "grid",
      ...gridLayout(),
    });
  });

  it.each([
    ["missing", null],
    ["empty", ""],
    ["corrupt", "{not json"],
    ["JSON null", "null"],
    ["without state", JSON.stringify(gridLayout())],
    ["the wrong shape", envelope({ columns: [] })],
  ])("returns null when the data is %s", (_name, raw) => {
    expect(parseLegacyLayout(raw, "grid")).toBeNull();
  });
});

describe("loadPage", () => {
  it("prefers the saved page over the legacy key", () => {
    const page = pageWithInner(innerFlex());
    const makeDefault = vi.fn(def);
    expect(
      loadPage("grid", { root: page }, envelope(gridLayout()), makeDefault),
    ).toStrictEqual(page);
    expect(makeDefault).not.toHaveBeenCalled();
  });

  it("falls back to the legacy key when the saved page is unreadable", () => {
    expect(
      loadPage("grid", { root: "garbage" }, envelope(gridLayout()), def),
    ).toStrictEqual({ kind: "grid", ...gridLayout() });
  });

  it("rejects a root whose kind does not match the page", () => {
    const root = { kind: "flex", ...flexLayout() };
    expect(
      loadPage("grid", { root }, envelope(gridLayout()), def),
    ).toStrictEqual({ kind: "grid", ...gridLayout() });
  });

  it.each([undefined, null, "x", {}])(
    "falls back to the default when both are unreadable (%j)",
    (persisted) => {
      expect(loadPage("flex", persisted, "{not json", def)).toBe(
        defaultContainer,
      );
    },
  );
});

describe("isGridLayout", () => {
  const base = gridLayout();
  const firstTrack = base.columns[0];
  const item = base.items[0];

  it("accepts a valid layout, including named areas and dot cells", () => {
    expect(isGridLayout(base)).toBe(true);
    expect(isGridLayout({ ...base, gridTemplateAreas: [["a", "b"]] })).toBe(
      true,
    );
    expect(isGridLayout({ ...base, gridTemplateAreas: [[".", "a-1"]] })).toBe(
      true,
    );
  });

  it.each<[string, unknown]>([
    ["null", null],
    ["a string", "layout"],
    ["numeric track id", { ...base, columns: [{ ...firstTrack, id: 1 }] }],
    ["negative track value", { ...base, rows: [{ ...firstTrack, value: -1 }] }],
    ["non-finite value", { ...base, rows: [{ ...firstTrack, value: null }] }],
    ["unknown unit", { ...base, columns: [{ ...firstTrack, unit: "em" }] }],
    ["negative gap", { ...base, gap: { row: -1, column: 0 } }],
    ["missing gap", { ...base, gap: undefined }],
    ["unknown justifyItems", { ...base, justifyItems: "space-between" }],
    ["unknown alignItems", { ...base, alignItems: "baseline" }],
    ["unknown justifyContent", { ...base, justifyContent: "left" }],
    ["unknown alignContent", { ...base, alignContent: "left" }],
    ["items not an array", { ...base, items: {} }],
    ["null item", { ...base, items: [null] }],
    ["start equal to end", { ...base, items: [{ ...item, gridRowEnd: 1 }] }],
    ["fractional line", { ...base, items: [{ ...item, gridColumnEnd: 2.5 }] }],
    ["missing label", { ...base, items: [{ ...item, label: undefined }] }],
    ["unknown alignSelf", { ...base, items: [{ ...item, alignSelf: "x" }] }],
    [
      "content value as justifySelf",
      { ...base, items: [{ ...item, justifySelf: "space-around" }] },
    ],
    ["flat areas", { ...base, gridTemplateAreas: ["a"] }],
    ["numeric area", { ...base, gridTemplateAreas: [[1]] }],
    ["no area rows", { ...base, gridTemplateAreas: [] }],
    ["an empty area row", { ...base, gridTemplateAreas: [[]] }],
    ["ragged areas", { ...base, gridTemplateAreas: [["a", "b"], ["a"]] }],
    ["area name with a space", { ...base, gridTemplateAreas: [["a b"]] }],
    ["area name with a quote", { ...base, gridTemplateAreas: [['a"']] }],
    ["duplicate track ids", { ...base, rows: base.columns }],
    ["duplicate item ids", { ...base, items: [item, item] }],
  ])("rejects %s", (_name, value) => {
    expect(isGridLayout(value)).toBe(false);
  });
});

describe("isFlexLayout", () => {
  const base = flexLayout();
  const item = base.items[0];
  const withItem = (patch: object) => ({
    ...base,
    items: [{ ...item, ...patch }],
  });

  it("accepts a valid layout", () => {
    expect(isFlexLayout(base)).toBe(true);
    expect(isFlexLayout({ ...base, items: [] })).toBe(true);
  });

  it.each<[string, unknown]>([
    ["null", null],
    ["a string", "layout"],
    ["an empty object", {}],
    ["unknown direction", { ...base, direction: "up" }],
    ["unknown wrap", { ...base, wrap: "yes" }],
    ["unknown justifyContent", { ...base, justifyContent: "stretch" }],
    ["unknown alignItems", { ...base, alignItems: "space-between" }],
    ["unknown alignContent", { ...base, alignContent: "baseline" }],
    ["missing gap", { ...base, gap: undefined }],
    ["negative gap", { ...base, gap: { row: -1, column: 0 } }],
    ["non-array items", { ...base, items: "nope" }],
    ["null item", { ...base, items: [null] }],
    ["numeric id", withItem({ id: 7 })],
    ["missing label", withItem({ label: undefined })],
    ["missing color", withItem({ color: undefined })],
    ["negative grow", withItem({ grow: -1 })],
    ["string shrink", withItem({ shrink: "1" })],
    ["missing basis", withItem({ basis: undefined })],
    ["negative basis", withItem({ basis: { value: -1, unit: "px" } })],
    ["unknown basis unit", withItem({ basis: { value: 1, unit: "em" } })],
    ["infinite order", withItem({ order: Infinity })],
    ["unknown alignSelf", withItem({ alignSelf: "left" })],
    ["fractional order", withItem({ order: 1.5 })],
    ["duplicate item ids", { ...base, items: [item, item] }],
  ])("rejects %s", (_name, value) => {
    expect(isFlexLayout(value)).toBe(false);
  });
});
