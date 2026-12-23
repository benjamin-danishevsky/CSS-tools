import { create } from "zustand";
import { temporal } from "zundo";
import { persist } from "zustand/middleware";
import { shallow } from "zustand/shallow";
import {
  ALIGNMENT_VALUES,
  CONTENT_ALIGNMENT_VALUES,
  TRACK_UNITS,
} from "../types/grid";
import type {
  GridItem,
  GridState,
  GridStore,
  PresetKey,
  TrackDefinition,
} from "../types/grid";
import { parseTrackString } from "../lib/gridParser";
import { paletteColor } from "../lib/itemColors";
import { maxIdNumber } from "../lib/idCounter";
import { createUndoGrouping } from "../lib/undoGrouping";
import {
  hasUniqueIds,
  isOneOf,
  isRecord,
  isSize,
  toSize,
} from "../lib/validate";
import {
  finishInit,
  makeHistoryActions,
  makeReplaceLayout,
  temporalOptions,
} from "./storeHelpers";
import type { UndoableStore } from "./storeHelpers";

const undoGrouping = createUndoGrouping();

let trackCounter = 0;
let itemCounter = 0;

function makeTrackId(): string {
  return `track-${++trackCounter}`;
}

function makeItemId(): string {
  return `item-${++itemCounter}`;
}

/** Tracks from a CSS track list, e.g. `tracks("200px 1fr auto")`. */
function tracks(list: string): TrackDefinition[] {
  return parseTrackString(list, makeTrackId);
}

/** A `[start, end]` pair of grid lines. */
type LineSpan = readonly [start: number, end: number];

/**
 * A preset item. `index` picks the palette colour; the spans are the column
 * and row lines it occupies. `extras` adds optional fields such as alignment.
 */
function item(
  label: string,
  index: number,
  [gridColumnStart, gridColumnEnd]: LineSpan,
  [gridRowStart, gridRowEnd]: LineSpan,
  extras?: Pick<GridItem, "justifySelf" | "alignSelf">,
): GridItem {
  return {
    id: makeItemId(),
    label,
    color: paletteColor(index),
    gridColumnStart,
    gridColumnEnd,
    gridRowStart,
    gridRowEnd,
    ...extras,
  };
}

function makeInitialState(): GridState {
  return {
    columns: tracks("1fr 1fr 1fr"),
    rows: tracks("1fr 1fr 1fr"),
    gap: { row: 8, column: 8 },
    justifyItems: "stretch",
    alignItems: "stretch",
    justifyContent: "stretch",
    alignContent: "stretch",
    items: [],
    selectedItemId: null,
    gridTemplateAreas: null,
  };
}

/** One row of equal columns, one item per label (Pricing, Kanban). */
function makeEqualColumnsPreset(labels: readonly string[]): Partial<GridState> {
  return {
    columns: tracks(labels.map(() => "1fr").join(" ")),
    rows: tracks("1fr"),
    gap: { row: 16, column: 16 },
    items: labels.map((label, i) => item(label, i, [i + 1, i + 2], [1, 2])),
  };
}

// Presets only list what differs from the initial state.
const PRESETS: Record<PresetKey, () => Partial<GridState>> = {
  "holy-grail": () => ({
    columns: tracks("200px 1fr 200px"),
    rows: tracks("auto 1fr auto"),
    gap: { row: 0, column: 0 },
    items: [
      item("Header", 0, [1, 4], [1, 2]),
      item("Nav", 1, [1, 2], [2, 3]),
      item("Main", 2, [2, 3], [2, 3]),
      item("Aside", 3, [3, 4], [2, 3]),
      item("Footer", 4, [1, 4], [3, 4]),
    ],
    gridTemplateAreas: [
      ["header", "header", "header"],
      ["nav", "main", "aside"],
      ["footer", "footer", "footer"],
    ],
  }),
  "app-shell": () => ({
    columns: tracks("240px 1fr"),
    rows: tracks("auto 1fr"),
    gap: { row: 0, column: 0 },
    items: [
      item("Header", 0, [1, 3], [1, 2]),
      item("Sidebar", 1, [1, 2], [2, 3]),
      item("Main", 2, [2, 3], [2, 3]),
    ],
    gridTemplateAreas: [
      ["header", "header"],
      ["sidebar", "main"],
    ],
  }),
  dashboard: () => ({
    columns: tracks("1fr 1fr 1fr 1fr"),
    rows: tracks("auto 1fr 1fr"),
    gap: { row: 16, column: 16 },
    items: [
      item("Stats", 0, [1, 5], [1, 2]),
      item("Chart", 1, [1, 3], [2, 3]),
      item("Table", 2, [3, 5], [2, 3]),
      item("Activity", 3, [1, 3], [3, 4]),
      item("Sidebar", 4, [3, 5], [3, 4]),
    ],
  }),
  blog: () => ({
    columns: tracks("2fr 1fr"),
    rows: tracks("auto 1fr auto"),
    gap: { row: 16, column: 16 },
    items: [
      item("Header", 0, [1, 3], [1, 2]),
      item("Article", 1, [1, 2], [2, 3]),
      item("Sidebar", 2, [2, 3], [2, 3]),
      item("Footer", 3, [1, 3], [3, 4]),
    ],
    gridTemplateAreas: [
      ["header", "header"],
      ["article", "sidebar"],
      ["footer", "footer"],
    ],
  }),
  "split-screen": () => ({
    columns: tracks("1fr 1fr"),
    rows: tracks("1fr"),
    gap: { row: 0, column: 0 },
    items: [item("Left", 0, [1, 2], [1, 2]), item("Right", 1, [2, 3], [1, 2])],
  }),
  "hero-landing": () => ({
    columns: tracks("1fr 1fr 1fr"),
    rows: tracks("auto 1fr auto"),
    gap: { row: 16, column: 16 },
    items: [
      item("Hero", 0, [1, 4], [1, 2]),
      item("Feature 1", 1, [1, 2], [2, 3]),
      item("Feature 2", 2, [2, 3], [2, 3]),
      item("Feature 3", 3, [3, 4], [2, 3]),
      item("Footer", 4, [1, 4], [3, 4]),
    ],
    gridTemplateAreas: [
      ["hero", "hero", "hero"],
      ["feature-1", "feature-2", "feature-3"],
      ["footer", "footer", "footer"],
    ],
  }),
  pricing: () => makeEqualColumnsPreset(["Basic", "Pro", "Enterprise"]),
  kanban: () => makeEqualColumnsPreset(["To Do", "In Progress", "Done"]),
  gallery: () => ({
    columns: tracks("1fr 1fr 1fr"),
    rows: tracks("1fr 1fr 1fr"),
    gap: { row: 8, column: 8 },
    items: [
      item("Featured", 0, [1, 3], [1, 3]),
      item("Thumb 1", 1, [3, 4], [1, 2]),
      item("Thumb 2", 2, [3, 4], [2, 3]),
      item("Thumb 3", 3, [1, 2], [3, 4]),
      item("Thumb 4", 4, [2, 3], [3, 4]),
      item("Thumb 5", 5, [3, 4], [3, 4]),
    ],
  }),
};

// The fields that are both undoable and saved: the grid data, without the
// transient selection or the (stable) action functions.
function pickLayout(state: Omit<GridState, "selectedItemId">) {
  return {
    columns: state.columns,
    rows: state.rows,
    gap: state.gap,
    justifyItems: state.justifyItems,
    alignItems: state.alignItems,
    justifyContent: state.justifyContent,
    alignContent: state.alignContent,
    items: state.items,
    gridTemplateAreas: state.gridTemplateAreas,
  };
}

type GridLayout = ReturnType<typeof pickLayout>;

function isTrackList(value: unknown): value is TrackDefinition[] {
  return (
    Array.isArray(value) &&
    value.every(
      (t: unknown) =>
        isRecord(t) &&
        typeof t.id === "string" &&
        isSize(t.value) &&
        isOneOf(t.unit, TRACK_UNITS),
    )
  );
}

function isLinePair(start: unknown, end: unknown): boolean {
  return (
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    (start as number) < (end as number)
  );
}

function isSelfAlignment(value: unknown): boolean {
  return value === undefined || isOneOf(value, ALIGNMENT_VALUES);
}

function isItem(value: unknown): value is GridItem {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.label === "string" &&
    typeof value.color === "string" &&
    isLinePair(value.gridColumnStart, value.gridColumnEnd) &&
    isLinePair(value.gridRowStart, value.gridRowEnd) &&
    isSelfAlignment(value.justifySelf) &&
    isSelfAlignment(value.alignSelf)
  );
}

// A CSS area name, or "." for an empty cell.
const AREA_NAME = /^[A-Za-z_-][\w-]*$|^\.$/;

function isTemplateAreas(value: unknown): value is string[][] | null {
  if (value === null) return true;
  if (!Array.isArray(value) || value.length === 0) return false;
  const rows: unknown[] = value;
  const [first] = rows;
  if (!Array.isArray(first) || first.length === 0) return false;
  return rows.every(
    (row) =>
      Array.isArray(row) &&
      row.length === first.length &&
      row.every(
        (name: unknown) => typeof name === "string" && AREA_NAME.test(name),
      ),
  );
}

/**
 * Make a line span valid: lines are at least 1 (the inputs declare min=1;
 * line 0 is invalid CSS), a reversed span is swapped, and an empty span is
 * widened to one track. Shared by the actions and the reload repair so a
 * session and a reload agree.
 */
function toLineSpan(start: number, end: number): [number, number] {
  const [low, high] = [start, end]
    .map((line) => Math.max(line, 1))
    .sort((a, b) => a - b);
  return [low, low === high ? low + 1 : high];
}

/** An integer line from user input, or `fallback` when it is not finite. */
function toLine(value: number, fallback: number): number {
  return Number.isFinite(value) ? Math.round(value) : fallback;
}

// Older saved layouts (from before the actions sanitised) can hold negative or
// non-finite (null in JSON) sizes and empty or reversed line spans. Repair those
// rather than discard the user's layout; anything else is left for
// `isGridLayout` to reject.
function repairSize(value: unknown): unknown {
  if (value === null) return 0;
  return typeof value === "number" ? toSize(value) : value;
}

function repairTracks(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  return value.map((t: unknown) =>
    isRecord(t) ? { ...t, value: repairSize(t.value) } : t,
  );
}

function repairLines(start: unknown, end: unknown): [unknown, unknown] {
  if (!Number.isInteger(start) || !Number.isInteger(end)) return [start, end];
  return toLineSpan(start as number, end as number);
}

function repairItem(item: unknown): unknown {
  if (!isRecord(item)) return item;
  const [gridColumnStart, gridColumnEnd] = repairLines(
    item.gridColumnStart,
    item.gridColumnEnd,
  );
  const [gridRowStart, gridRowEnd] = repairLines(
    item.gridRowStart,
    item.gridRowEnd,
  );
  return {
    ...item,
    gridColumnStart,
    gridColumnEnd,
    gridRowStart,
    gridRowEnd,
  };
}

function repairLayout(value: unknown): unknown {
  if (!isRecord(value)) return value;
  const { gap, items } = value;
  return {
    ...value,
    columns: repairTracks(value.columns),
    rows: repairTracks(value.rows),
    gap: isRecord(gap)
      ? { row: repairSize(gap.row), column: repairSize(gap.column) }
      : gap,
    items: Array.isArray(items) ? items.map(repairItem) : items,
  };
}

/** Whether saved data is a grid layout that is safe to restore. */
export function isGridLayout(value: unknown): value is GridLayout {
  return (
    isRecord(value) &&
    isTrackList(value.columns) &&
    isTrackList(value.rows) &&
    hasUniqueIds([...value.columns, ...value.rows]) &&
    isRecord(value.gap) &&
    isSize(value.gap.row) &&
    isSize(value.gap.column) &&
    isOneOf(value.justifyItems, ALIGNMENT_VALUES) &&
    isOneOf(value.alignItems, ALIGNMENT_VALUES) &&
    isOneOf(value.justifyContent, CONTENT_ALIGNMENT_VALUES) &&
    isOneOf(value.alignContent, CONTENT_ALIGNMENT_VALUES) &&
    Array.isArray(value.items) &&
    value.items.every(isItem) &&
    hasUniqueIds(value.items) &&
    isTemplateAreas(value.gridTemplateAreas)
  );
}

// Restored ids come from an earlier session, so move the counters past them.
function seedIdCounters({ columns, rows, items }: GridLayout): void {
  trackCounter = maxIdNumber(
    [...columns, ...rows].map((t) => t.id),
    "track-",
  );
  itemCounter = maxIdNumber(
    items.map((item) => item.id),
    "item-",
  );
}

/** `next` when it differs from `current` (shallowly), otherwise `current`. */
function keepIfSame<T extends object>(current: T, next: T): T {
  return shallow(current, next) ? current : next;
}

/**
 * Apply `update` to the entry with `id`. Returns the original array when
 * nothing changed, so zundo's shallow `equality` records no undo step for a
 * no-op (dropping an item on its own cell, a resize that rounds to the same
 * value).
 */
function updateById<T extends { id: string }>(
  list: T[],
  id: string,
  update: (entry: T) => T,
): T[] {
  const index = list.findIndex((entry) => entry.id === id);
  if (index === -1) return list;
  const current = list[index];
  const next = keepIfSame(current, update(current));
  if (next === current) return list;
  return list.with(index, next);
}

export const useGridStore = create<GridStore>()(
  temporal(
    persist<GridStore, [["temporal", unknown]], [], GridLayout>(
      (set, get) => {
        const replaceLayout = makeReplaceLayout<GridState>(
          set,
          get,
          pickLayout,
          undoGrouping,
        );

        return {
          ...makeInitialState(),

          addTrack: (type, track) =>
            set((state) => ({
              [type]: [
                ...state[type],
                {
                  id: makeTrackId(),
                  value: track?.value ?? 1,
                  unit: track?.unit ?? "fr",
                },
              ],
            })),

          removeTrack: (type, id) =>
            set((state) => ({
              [type]: state[type].filter((t) => t.id !== id),
            })),

          // Per-axis shorthands, kept for the components that use them.
          addColumn: (track) => get().addTrack("columns", track),
          removeColumn: (id) => get().removeTrack("columns", id),
          addRow: (track) => get().addTrack("rows", track),
          removeRow: (id) => get().removeTrack("rows", id),

          updateTrack: (type, id, update) =>
            set((state) => ({
              [type]: updateById(state[type], id, (t) => {
                const next = { ...t, ...update };
                return { ...next, value: toSize(next.value) };
              }),
            })),

          setGap: (gap) =>
            set((state) => ({
              gap: keepIfSame(state.gap, {
                row: toSize(gap.row ?? state.gap.row),
                column: toSize(gap.column ?? state.gap.column),
              }),
            })),

          addItem: () =>
            set((state) => {
              const num = state.items.length + 1;
              const newItem: GridItem = {
                id: makeItemId(),
                label: `Item ${num}`,
                color: paletteColor(num - 1),
                gridColumnStart: 1,
                gridColumnEnd: 2,
                gridRowStart: 1,
                gridRowEnd: 2,
              };
              return { items: [...state.items, newItem] };
            }),

          updateItem: (id, update) =>
            set((state) => ({
              items: updateById(state.items, id, (item) => {
                const next = { ...item, ...update };
                [next.gridColumnStart, next.gridColumnEnd] = toLineSpan(
                  toLine(next.gridColumnStart, item.gridColumnStart),
                  toLine(next.gridColumnEnd, item.gridColumnEnd),
                );
                [next.gridRowStart, next.gridRowEnd] = toLineSpan(
                  toLine(next.gridRowStart, item.gridRowStart),
                  toLine(next.gridRowEnd, item.gridRowEnd),
                );
                // "No self-alignment" is an absent key, so clearing an unset
                // one changes nothing.
                if (next.justifySelf === undefined) delete next.justifySelf;
                if (next.alignSelf === undefined) delete next.alignSelf;
                return next;
              }),
            })),

          removeItem: (id) =>
            set((state) => ({
              items: state.items.filter((item) => item.id !== id),
              selectedItemId:
                state.selectedItemId === id ? null : state.selectedItemId,
            })),

          selectItem: (id) => set({ selectedItemId: id }),

          setAlignment: (property, value) => set({ [property]: value }),

          setGridTemplateAreas: (areas) => set({ gridTemplateAreas: areas }),

          // Only an existing cell, and only a name `isTemplateAreas` accepts,
          // so a bad edit can never make the saved layout fail to load.
          updateAreaName: (row, col, name) =>
            set((state) => {
              const areas = state.gridTemplateAreas;
              const cells = areas && Object.hasOwn(areas, row) && areas[row];
              if (!cells || !Object.hasOwn(cells, col)) return state;
              if (!AREA_NAME.test(name) || cells[col] === name) return state;
              return {
                gridTemplateAreas: areas.with(row, cells.with(col, name)),
              };
            }),

          reset: () => replaceLayout(makeInitialState()),

          loadPreset: (preset) => {
            const factory = PRESETS[preset];
            replaceLayout({ ...makeInitialState(), ...factory() });
          },

          // Looked up lazily, and annotated to avoid a circular inference:
          // the store does not exist yet while it is built.
          ...makeHistoryActions(
            (): UndoableStore => useGridStore,
            undoGrouping,
          ),

          breakUndoGroup: () => undoGrouping.breakGroup(),
        };
      },
      {
        name: "css-tools-grid-layout",
        version: 1,
        // Without `migrate`, zustand discards saved state whose version
        // differs. `merge` validates whatever comes back, so passing it
        // through is safe. A version bump that changes the saved shape needs
        // a real migration here.
        migrate: (persisted) => persisted as GridLayout,
        partialize: pickLayout,
        merge: (persisted, current) => {
          const repaired = repairLayout(persisted);
          if (!isGridLayout(repaired)) return current;
          const layout = pickLayout(repaired);
          seedIdCounters(layout);
          return { ...current, ...layout };
        },
      },
    ),
    temporalOptions<GridStore, GridLayout>(pickLayout, undoGrouping),
  ),
);

finishInit(useGridStore, undoGrouping);
