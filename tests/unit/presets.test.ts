import { describe, it, expect } from "vitest";
import {
  FLEX_PRESET_OPTIONS,
  GRID_PRESET_OPTIONS,
  flexPreset,
  gridPreset,
  initialContainer,
  initialFlexContainer,
  initialGridContainer,
  presetContainer,
} from "../../src/lib/presets";
import { createIdSource } from "../../src/lib/idCounter";
import { ITEM_COLORS } from "../../src/lib/itemColors";
import { sizeToCSS } from "../../src/lib/formatSize";
import type { FlexPresetKey } from "../../src/types/flex";
import type { PresetKey } from "../../src/types/grid";
import type { GridContainer } from "../../src/types/layout";

const newIds = () => createIdSource({ item: "p-item-", track: "p-track-" });

const GRID_KEYS: PresetKey[] = [
  "holy-grail",
  "app-shell",
  "dashboard",
  "blog",
  "split-screen",
  "hero-landing",
  "pricing",
  "kanban",
  "gallery",
];

const FLEX_KEYS: FlexPresetKey[] = [
  "flex-navbar",
  "flex-centered",
  "flex-card-wrap",
  "flex-sidebar",
  "flex-equal-columns",
];

/** Columns, rows, gap, items as "label cs/ce rs/re", and area rows. */
const summary = (c: GridContainer) => ({
  columns: c.columns.map(sizeToCSS).join(" "),
  rows: c.rows.map(sizeToCSS).join(" "),
  gap: [c.gap.row, c.gap.column],
  items: c.items.map(
    (i) =>
      `${i.label} ${i.gridColumnStart}/${i.gridColumnEnd} ${i.gridRowStart}/${i.gridRowEnd}`,
  ),
  areas: c.gridTemplateAreas?.map((row) => row.join(" ")) ?? null,
});

const GRID_DEFINITIONS: Record<PresetKey, ReturnType<typeof summary>> = {
  "holy-grail": {
    columns: "200px 1fr 200px",
    rows: "auto 1fr auto",
    gap: [0, 0],
    items: [
      "Header 1/4 1/2",
      "Nav 1/2 2/3",
      "Main 2/3 2/3",
      "Aside 3/4 2/3",
      "Footer 1/4 3/4",
    ],
    areas: ["header header header", "nav main aside", "footer footer footer"],
  },
  "app-shell": {
    columns: "240px 1fr",
    rows: "auto 1fr",
    gap: [0, 0],
    items: ["Header 1/3 1/2", "Sidebar 1/2 2/3", "Main 2/3 2/3"],
    areas: ["header header", "sidebar main"],
  },
  dashboard: {
    columns: "1fr 1fr 1fr 1fr",
    rows: "auto 1fr 1fr",
    gap: [16, 16],
    items: [
      "Stats 1/5 1/2",
      "Chart 1/3 2/3",
      "Table 3/5 2/3",
      "Activity 1/3 3/4",
      "Sidebar 3/5 3/4",
    ],
    areas: null,
  },
  blog: {
    columns: "2fr 1fr",
    rows: "auto 1fr auto",
    gap: [16, 16],
    items: [
      "Header 1/3 1/2",
      "Article 1/2 2/3",
      "Sidebar 2/3 2/3",
      "Footer 1/3 3/4",
    ],
    areas: ["header header", "article sidebar", "footer footer"],
  },
  "split-screen": {
    columns: "1fr 1fr",
    rows: "1fr",
    gap: [0, 0],
    items: ["Left 1/2 1/2", "Right 2/3 1/2"],
    areas: null,
  },
  "hero-landing": {
    columns: "1fr 1fr 1fr",
    rows: "auto 1fr auto",
    gap: [16, 16],
    items: [
      "Hero 1/4 1/2",
      "Feature 1 1/2 2/3",
      "Feature 2 2/3 2/3",
      "Feature 3 3/4 2/3",
      "Footer 1/4 3/4",
    ],
    areas: [
      "hero hero hero",
      "feature-1 feature-2 feature-3",
      "footer footer footer",
    ],
  },
  pricing: {
    columns: "1fr 1fr 1fr",
    rows: "1fr",
    gap: [16, 16],
    items: ["Basic 1/2 1/2", "Pro 2/3 1/2", "Enterprise 3/4 1/2"],
    areas: null,
  },
  kanban: {
    columns: "1fr 1fr 1fr",
    rows: "1fr",
    gap: [16, 16],
    items: ["To Do 1/2 1/2", "In Progress 2/3 1/2", "Done 3/4 1/2"],
    areas: null,
  },
  gallery: {
    columns: "1fr 1fr 1fr",
    rows: "1fr 1fr 1fr",
    gap: [8, 8],
    items: [
      "Featured 1/3 1/3",
      "Thumb 1 3/4 1/2",
      "Thumb 2 3/4 2/3",
      "Thumb 3 1/2 3/4",
      "Thumb 4 2/3 3/4",
      "Thumb 5 3/4 3/4",
    ],
    areas: null,
  },
};

describe("initial containers", () => {
  it("initialGridContainer is an empty 3x3 grid", () => {
    const grid = initialGridContainer(newIds());
    expect(grid).toMatchObject({
      kind: "grid",
      gap: { row: 8, column: 8 },
      justifyItems: "stretch",
      alignItems: "stretch",
      justifyContent: "stretch",
      alignContent: "stretch",
      items: [],
      gridTemplateAreas: null,
    });
    expect(summary(grid)).toMatchObject({
      columns: "1fr 1fr 1fr",
      rows: "1fr 1fr 1fr",
    });
    expect([...grid.columns, ...grid.rows].map((t) => t.id)).toEqual(
      [1, 2, 3, 4, 5, 6].map((n) => `p-track-${n}`),
    );
  });

  it("initialFlexContainer has three 0 1 auto items", () => {
    const flex = initialFlexContainer(newIds());
    expect(flex).toMatchObject({
      kind: "flex",
      direction: "row",
      wrap: "nowrap",
      justifyContent: "flex-start",
      alignItems: "stretch",
      alignContent: "stretch",
      gap: { row: 8, column: 8 },
    });
    expect(flex.items).toEqual(
      [1, 2, 3].map((n) => ({
        id: `p-item-${n}`,
        label: `Item ${n}`,
        color: ITEM_COLORS[n - 1],
        grow: 0,
        shrink: 1,
        basis: { value: 0, unit: "auto" },
        order: 0,
      })),
    );
  });

  it("initialContainer follows the kind", () => {
    expect(initialContainer("grid", newIds()).kind).toBe("grid");
    expect(initialContainer("flex", newIds()).kind).toBe("flex");
  });
});

describe("presets", () => {
  it.each(GRID_KEYS)("%s is a grid matching its definition", (key) => {
    const grid = gridPreset(key, newIds());
    expect(grid.kind).toBe("grid");
    expect(summary(grid)).toEqual(GRID_DEFINITIONS[key]);
    expect(grid.items.map((i) => i.color)).toEqual(
      ITEM_COLORS.slice(0, grid.items.length),
    );
    expect(presetContainer(key, newIds())).toEqual(grid);
  });

  it.each(GRID_KEYS)("%s takes unique ids from the source", (key) => {
    const { columns, rows, items } = gridPreset(key, newIds());
    const trackIds = [...columns, ...rows].map((t) => t.id);
    const itemIds = items.map((i) => i.id);
    trackIds.forEach((id) => expect(id).toMatch(/^p-track-\d+$/));
    itemIds.forEach((id) => expect(id).toMatch(/^p-item-\d+$/));
    expect(new Set([...trackIds, ...itemIds]).size).toBe(
      trackIds.length + itemIds.length,
    );
  });

  it.each(FLEX_KEYS)("%s is a flex container with source ids", (key) => {
    const flex = flexPreset(key, newIds());
    expect(flex.kind).toBe("flex");
    flex.items.forEach((i) => expect(i.id).toMatch(/^p-item-\d+$/));
    expect(new Set(flex.items.map((i) => i.id)).size).toBe(flex.items.length);
    expect(presetContainer(key, newIds())).toEqual(flex);
  });

  it("flex-navbar", () => {
    const flex = flexPreset("flex-navbar", newIds());
    expect(flex.justifyContent).toBe("space-between");
    expect(flex.alignItems).toBe("center");
    expect(flex.items.map((i) => i.label)).toEqual([
      "Logo",
      "Links",
      "Sign in",
    ]);
  });

  const item = (
    label: string,
    grow: number,
    shrink: number,
    value: number,
    unit: string,
  ) => ({ label, grow, shrink, basis: { value, unit } });

  it.each([
    [
      "flex-centered",
      { justifyContent: "center", alignItems: "center" },
      [item("Card", 0, 1, 300, "px")],
    ],
    [
      "flex-card-wrap",
      { wrap: "wrap", gap: { row: 16, column: 16 } },
      [1, 2, 3, 4, 5, 6].map((n) => item(`Card ${n}`, 1, 1, 160, "px")),
    ],
    [
      "flex-sidebar",
      { gap: { row: 8, column: 8 } },
      [item("Sidebar", 0, 0, 240, "px"), item("Main", 1, 1, 0, "px")],
    ],
    [
      "flex-equal-columns",
      { gap: { row: 16, column: 16 } },
      [1, 2, 3].map((n) => item(`Column ${n}`, 1, 1, 0, "px")),
    ],
  ] as const)("%s matches its definition", (key, container, items) => {
    const flex = flexPreset(key, newIds());
    expect(flex).toMatchObject({ direction: "row", ...container });
    expect(flex.items).toMatchObject(items);
    expect(flex.items).toHaveLength(items.length);
  });
});

describe("preset menu options", () => {
  it("lists every grid preset with its label", () => {
    expect(GRID_PRESET_OPTIONS.map((o) => o.key)).toEqual(GRID_KEYS);
    expect(GRID_PRESET_OPTIONS.map((o) => o.label)).toEqual([
      "Holy Grail",
      "App Shell",
      "Dashboard",
      "Blog / Article",
      "Split Screen",
      "Hero Landing",
      "Pricing Table",
      "Kanban Board",
      "Gallery",
    ]);
  });

  it("lists every flex preset with its label", () => {
    expect(FLEX_PRESET_OPTIONS.map((o) => o.key)).toEqual(FLEX_KEYS);
    expect(FLEX_PRESET_OPTIONS.map((o) => o.label)).toEqual([
      "Navbar",
      "Centered",
      "Card Wrap",
      "Sidebar + Main",
      "Equal Columns",
    ]);
  });
});
