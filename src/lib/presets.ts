/**
 * Starting layouts and presets for either container kind. Ids come from the
 * caller's `IdSource`.
 */
import type { FlexBasis, FlexPresetKey } from "../types/flex";
import type { PresetKey, TrackDefinition } from "../types/grid";
import type {
  Container,
  ContainerKind,
  FlexContainer,
  FlexItemNode,
  GridContainer,
} from "../types/layout";
import { newFlexItem, newGridItem } from "./containerOps";
import { parseTrackString } from "./gridParser";
import type { IdSource } from "./idCounter";

type GridOverrides = Partial<Omit<GridContainer, "kind">>;
type FlexOverrides = Partial<Omit<FlexContainer, "kind">>;

export type AnyPresetKey = PresetKey | FlexPresetKey;

export const GRID_PRESET_OPTIONS: { key: PresetKey; label: string }[] = [
  { key: "holy-grail", label: "Holy Grail" },
  { key: "app-shell", label: "App Shell" },
  { key: "dashboard", label: "Dashboard" },
  { key: "blog", label: "Blog / Article" },
  { key: "split-screen", label: "Split Screen" },
  { key: "hero-landing", label: "Hero Landing" },
  { key: "pricing", label: "Pricing Table" },
  { key: "kanban", label: "Kanban Board" },
  { key: "gallery", label: "Gallery" },
];

export const FLEX_PRESET_OPTIONS: { key: FlexPresetKey; label: string }[] = [
  { key: "flex-navbar", label: "Navbar" },
  { key: "flex-centered", label: "Centered" },
  { key: "flex-card-wrap", label: "Card Wrap" },
  { key: "flex-sidebar", label: "Sidebar + Main" },
  { key: "flex-equal-columns", label: "Equal Columns" },
];

/** Tracks from a CSS track list, e.g. `tracks(ids, "200px 1fr auto")`. */
function tracks(ids: IdSource, list: string): TrackDefinition[] {
  return parseTrackString(list, () => ids.track());
}

function makeItems(
  ids: IdSource,
  labels: readonly string[],
  grow?: number,
  shrink?: number,
  basis?: FlexBasis,
): FlexItemNode[] {
  return labels.map((label, i) =>
    newFlexItem(ids, label, i, grow, shrink, basis && { ...basis }),
  );
}

export function initialGridContainer(ids: IdSource): GridContainer {
  return {
    kind: "grid",
    columns: tracks(ids, "1fr 1fr 1fr"),
    rows: tracks(ids, "1fr 1fr 1fr"),
    gap: { row: 8, column: 8 },
    justifyItems: "stretch",
    alignItems: "stretch",
    justifyContent: "stretch",
    alignContent: "stretch",
    items: [],
    gridTemplateAreas: null,
  };
}

export function initialFlexContainer(ids: IdSource): FlexContainer {
  return {
    kind: "flex",
    direction: "row",
    wrap: "nowrap",
    justifyContent: "flex-start",
    alignItems: "stretch",
    alignContent: "stretch",
    gap: { row: 8, column: 8 },
    items: makeItems(ids, ["Item 1", "Item 2", "Item 3"]),
  };
}

export function initialContainer(
  kind: ContainerKind,
  ids: IdSource,
): Container {
  return kind === "grid" ? initialGridContainer(ids) : initialFlexContainer(ids);
}

/** One row of equal columns, one item per label (Pricing, Kanban). */
function makeEqualColumnsPreset(
  ids: IdSource,
  labels: readonly string[],
): GridOverrides {
  return {
    columns: tracks(ids, labels.map(() => "1fr").join(" ")),
    rows: tracks(ids, "1fr"),
    gap: { row: 16, column: 16 },
    items: labels.map((label, i) =>
      newGridItem(ids, label, i, [i + 1, i + 2], [1, 2]),
    ),
  };
}

// Presets only list what differs from the initial state.
const GRID_PRESETS: Record<PresetKey, (ids: IdSource) => GridOverrides> = {
  "holy-grail": (ids) => ({
    columns: tracks(ids, "200px 1fr 200px"),
    rows: tracks(ids, "auto 1fr auto"),
    gap: { row: 0, column: 0 },
    items: [
      newGridItem(ids, "Header", 0, [1, 4], [1, 2]),
      newGridItem(ids, "Nav", 1, [1, 2], [2, 3]),
      newGridItem(ids, "Main", 2, [2, 3], [2, 3]),
      newGridItem(ids, "Aside", 3, [3, 4], [2, 3]),
      newGridItem(ids, "Footer", 4, [1, 4], [3, 4]),
    ],
    gridTemplateAreas: [
      ["header", "header", "header"],
      ["nav", "main", "aside"],
      ["footer", "footer", "footer"],
    ],
  }),
  "app-shell": (ids) => ({
    columns: tracks(ids, "240px 1fr"),
    rows: tracks(ids, "auto 1fr"),
    gap: { row: 0, column: 0 },
    items: [
      newGridItem(ids, "Header", 0, [1, 3], [1, 2]),
      newGridItem(ids, "Sidebar", 1, [1, 2], [2, 3]),
      newGridItem(ids, "Main", 2, [2, 3], [2, 3]),
    ],
    gridTemplateAreas: [
      ["header", "header"],
      ["sidebar", "main"],
    ],
  }),
  dashboard: (ids) => ({
    columns: tracks(ids, "1fr 1fr 1fr 1fr"),
    rows: tracks(ids, "auto 1fr 1fr"),
    gap: { row: 16, column: 16 },
    items: [
      newGridItem(ids, "Stats", 0, [1, 5], [1, 2]),
      newGridItem(ids, "Chart", 1, [1, 3], [2, 3]),
      newGridItem(ids, "Table", 2, [3, 5], [2, 3]),
      newGridItem(ids, "Activity", 3, [1, 3], [3, 4]),
      newGridItem(ids, "Sidebar", 4, [3, 5], [3, 4]),
    ],
  }),
  blog: (ids) => ({
    columns: tracks(ids, "2fr 1fr"),
    rows: tracks(ids, "auto 1fr auto"),
    gap: { row: 16, column: 16 },
    items: [
      newGridItem(ids, "Header", 0, [1, 3], [1, 2]),
      newGridItem(ids, "Article", 1, [1, 2], [2, 3]),
      newGridItem(ids, "Sidebar", 2, [2, 3], [2, 3]),
      newGridItem(ids, "Footer", 3, [1, 3], [3, 4]),
    ],
    gridTemplateAreas: [
      ["header", "header"],
      ["article", "sidebar"],
      ["footer", "footer"],
    ],
  }),
  "split-screen": (ids) => ({
    columns: tracks(ids, "1fr 1fr"),
    rows: tracks(ids, "1fr"),
    gap: { row: 0, column: 0 },
    items: [
      newGridItem(ids, "Left", 0, [1, 2], [1, 2]),
      newGridItem(ids, "Right", 1, [2, 3], [1, 2]),
    ],
  }),
  "hero-landing": (ids) => ({
    columns: tracks(ids, "1fr 1fr 1fr"),
    rows: tracks(ids, "auto 1fr auto"),
    gap: { row: 16, column: 16 },
    items: [
      newGridItem(ids, "Hero", 0, [1, 4], [1, 2]),
      newGridItem(ids, "Feature 1", 1, [1, 2], [2, 3]),
      newGridItem(ids, "Feature 2", 2, [2, 3], [2, 3]),
      newGridItem(ids, "Feature 3", 3, [3, 4], [2, 3]),
      newGridItem(ids, "Footer", 4, [1, 4], [3, 4]),
    ],
    gridTemplateAreas: [
      ["hero", "hero", "hero"],
      ["feature-1", "feature-2", "feature-3"],
      ["footer", "footer", "footer"],
    ],
  }),
  pricing: (ids) => makeEqualColumnsPreset(ids, ["Basic", "Pro", "Enterprise"]),
  kanban: (ids) => makeEqualColumnsPreset(ids, ["To Do", "In Progress", "Done"]),
  gallery: (ids) => ({
    columns: tracks(ids, "1fr 1fr 1fr"),
    rows: tracks(ids, "1fr 1fr 1fr"),
    gap: { row: 8, column: 8 },
    items: [
      newGridItem(ids, "Featured", 0, [1, 3], [1, 3]),
      newGridItem(ids, "Thumb 1", 1, [3, 4], [1, 2]),
      newGridItem(ids, "Thumb 2", 2, [3, 4], [2, 3]),
      newGridItem(ids, "Thumb 3", 3, [1, 2], [3, 4]),
      newGridItem(ids, "Thumb 4", 4, [2, 3], [3, 4]),
      newGridItem(ids, "Thumb 5", 5, [3, 4], [3, 4]),
    ],
  }),
};

const FLEX_PRESETS: Record<FlexPresetKey, (ids: IdSource) => FlexOverrides> = {
  "flex-navbar": (ids) => ({
    justifyContent: "space-between",
    alignItems: "center",
    items: makeItems(ids, ["Logo", "Links", "Sign in"]),
  }),
  "flex-centered": (ids) => ({
    justifyContent: "center",
    alignItems: "center",
    items: makeItems(ids, ["Card"], 0, 1, { value: 300, unit: "px" }),
  }),
  "flex-card-wrap": (ids) => ({
    wrap: "wrap",
    gap: { row: 16, column: 16 },
    items: makeItems(
      ids,
      ["Card 1", "Card 2", "Card 3", "Card 4", "Card 5", "Card 6"],
      1,
      1,
      { value: 160, unit: "px" },
    ),
  }),
  "flex-sidebar": (ids) => ({
    items: [
      newFlexItem(ids, "Sidebar", 0, 0, 0, { value: 240, unit: "px" }),
      newFlexItem(ids, "Main", 1, 1, 1, { value: 0, unit: "px" }),
    ],
  }),
  "flex-equal-columns": (ids) => ({
    gap: { row: 16, column: 16 },
    items: makeItems(ids, ["Column 1", "Column 2", "Column 3"], 1, 1, {
      value: 0,
      unit: "px",
    }),
  }),
};

export function gridPreset(key: PresetKey, ids: IdSource): GridContainer {
  return { ...initialGridContainer(ids), ...GRID_PRESETS[key](ids) };
}

export function flexPreset(key: FlexPresetKey, ids: IdSource): FlexContainer {
  return { ...initialFlexContainer(ids), ...FLEX_PRESETS[key](ids) };
}

export function isFlexPresetKey(key: AnyPresetKey): key is FlexPresetKey {
  return Object.hasOwn(FLEX_PRESETS, key);
}

export function presetContainer(key: AnyPresetKey, ids: IdSource): Container {
  return isFlexPresetKey(key) ? flexPreset(key, ids) : gridPreset(key, ids);
}
