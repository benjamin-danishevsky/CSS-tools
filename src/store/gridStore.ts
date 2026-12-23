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
  GridState,
  GridStore,
  TrackDefinition,
  GridItem,
} from "../types/grid";
import { ITEM_COLORS } from "../lib/itemColors";
import { maxIdNumber } from "../lib/idCounter";
import { createUndoGrouping, sameIgnoringIds } from "../lib/undoGrouping";

const undoGrouping = createUndoGrouping();

let trackCounter = 0;
let itemCounter = 0;

function makeTrackId(): string {
  return `track-${++trackCounter}`;
}

function makeItemId(): string {
  return `item-${++itemCounter}`;
}

function makeDefaultColumns(): TrackDefinition[] {
  return [
    { id: makeTrackId(), value: 1, unit: "fr" },
    { id: makeTrackId(), value: 1, unit: "fr" },
    { id: makeTrackId(), value: 1, unit: "fr" },
  ];
}

function makeDefaultRows(): TrackDefinition[] {
  return [
    { id: makeTrackId(), value: 1, unit: "fr" },
    { id: makeTrackId(), value: 1, unit: "fr" },
    { id: makeTrackId(), value: 1, unit: "fr" },
  ];
}

function makeInitialState(): GridState {
  return {
    columns: makeDefaultColumns(),
    rows: makeDefaultRows(),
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

function makeHolyGrailPreset(): Partial<GridState> {
  return {
    columns: [
      { id: makeTrackId(), value: 200, unit: "px" },
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 200, unit: "px" },
    ],
    rows: [
      { id: makeTrackId(), value: 0, unit: "auto" },
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 0, unit: "auto" },
    ],
    gap: { row: 0, column: 0 },
    items: [
      {
        id: makeItemId(),
        label: "Header",
        color: ITEM_COLORS[0],
        gridColumnStart: 1,
        gridColumnEnd: 4,
        gridRowStart: 1,
        gridRowEnd: 2,
      },
      {
        id: makeItemId(),
        label: "Nav",
        color: ITEM_COLORS[1],
        gridColumnStart: 1,
        gridColumnEnd: 2,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Main",
        color: ITEM_COLORS[2],
        gridColumnStart: 2,
        gridColumnEnd: 3,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Aside",
        color: ITEM_COLORS[3],
        gridColumnStart: 3,
        gridColumnEnd: 4,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Footer",
        color: ITEM_COLORS[4],
        gridColumnStart: 1,
        gridColumnEnd: 4,
        gridRowStart: 3,
        gridRowEnd: 4,
      },
    ],
    gridTemplateAreas: [
      ["header", "header", "header"],
      ["nav", "main", "aside"],
      ["footer", "footer", "footer"],
    ],
    selectedItemId: null,
  };
}

function makeDashboardPreset(): Partial<GridState> {
  return {
    columns: [
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
    ],
    rows: [
      { id: makeTrackId(), value: 0, unit: "auto" },
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
    ],
    gap: { row: 16, column: 16 },
    items: [
      {
        id: makeItemId(),
        label: "Stats",
        color: ITEM_COLORS[0],
        gridColumnStart: 1,
        gridColumnEnd: 5,
        gridRowStart: 1,
        gridRowEnd: 2,
      },
      {
        id: makeItemId(),
        label: "Chart",
        color: ITEM_COLORS[1],
        gridColumnStart: 1,
        gridColumnEnd: 3,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Table",
        color: ITEM_COLORS[2],
        gridColumnStart: 3,
        gridColumnEnd: 5,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Activity",
        color: ITEM_COLORS[3],
        gridColumnStart: 1,
        gridColumnEnd: 3,
        gridRowStart: 3,
        gridRowEnd: 4,
      },
      {
        id: makeItemId(),
        label: "Sidebar",
        color: ITEM_COLORS[4],
        gridColumnStart: 3,
        gridColumnEnd: 5,
        gridRowStart: 3,
        gridRowEnd: 4,
      },
    ],
    selectedItemId: null,
    gridTemplateAreas: null,
  };
}

function makeGalleryPreset(): Partial<GridState> {
  return {
    columns: [
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
    ],
    rows: [
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
    ],
    gap: { row: 8, column: 8 },
    items: [
      {
        id: makeItemId(),
        label: "Featured",
        color: ITEM_COLORS[0],
        gridColumnStart: 1,
        gridColumnEnd: 3,
        gridRowStart: 1,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Thumb 1",
        color: ITEM_COLORS[1],
        gridColumnStart: 3,
        gridColumnEnd: 4,
        gridRowStart: 1,
        gridRowEnd: 2,
      },
      {
        id: makeItemId(),
        label: "Thumb 2",
        color: ITEM_COLORS[2],
        gridColumnStart: 3,
        gridColumnEnd: 4,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Thumb 3",
        color: ITEM_COLORS[3],
        gridColumnStart: 1,
        gridColumnEnd: 2,
        gridRowStart: 3,
        gridRowEnd: 4,
      },
      {
        id: makeItemId(),
        label: "Thumb 4",
        color: ITEM_COLORS[4],
        gridColumnStart: 2,
        gridColumnEnd: 3,
        gridRowStart: 3,
        gridRowEnd: 4,
      },
      {
        id: makeItemId(),
        label: "Thumb 5",
        color: ITEM_COLORS[5],
        gridColumnStart: 3,
        gridColumnEnd: 4,
        gridRowStart: 3,
        gridRowEnd: 4,
      },
    ],
    selectedItemId: null,
    gridTemplateAreas: null,
  };
}

function makeAppShellPreset(): Partial<GridState> {
  return {
    columns: [
      { id: makeTrackId(), value: 240, unit: "px" },
      { id: makeTrackId(), value: 1, unit: "fr" },
    ],
    rows: [
      { id: makeTrackId(), value: 0, unit: "auto" },
      { id: makeTrackId(), value: 1, unit: "fr" },
    ],
    gap: { row: 0, column: 0 },
    items: [
      {
        id: makeItemId(),
        label: "Header",
        color: ITEM_COLORS[0],
        gridColumnStart: 1,
        gridColumnEnd: 3,
        gridRowStart: 1,
        gridRowEnd: 2,
      },
      {
        id: makeItemId(),
        label: "Sidebar",
        color: ITEM_COLORS[1],
        gridColumnStart: 1,
        gridColumnEnd: 2,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Main",
        color: ITEM_COLORS[2],
        gridColumnStart: 2,
        gridColumnEnd: 3,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
    ],
    gridTemplateAreas: [
      ["header", "header"],
      ["sidebar", "main"],
    ],
    selectedItemId: null,
  };
}

function makeBlogPreset(): Partial<GridState> {
  return {
    columns: [
      { id: makeTrackId(), value: 2, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
    ],
    rows: [
      { id: makeTrackId(), value: 0, unit: "auto" },
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 0, unit: "auto" },
    ],
    gap: { row: 16, column: 16 },
    items: [
      {
        id: makeItemId(),
        label: "Header",
        color: ITEM_COLORS[0],
        gridColumnStart: 1,
        gridColumnEnd: 3,
        gridRowStart: 1,
        gridRowEnd: 2,
      },
      {
        id: makeItemId(),
        label: "Article",
        color: ITEM_COLORS[1],
        gridColumnStart: 1,
        gridColumnEnd: 2,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Sidebar",
        color: ITEM_COLORS[2],
        gridColumnStart: 2,
        gridColumnEnd: 3,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Footer",
        color: ITEM_COLORS[3],
        gridColumnStart: 1,
        gridColumnEnd: 3,
        gridRowStart: 3,
        gridRowEnd: 4,
      },
    ],
    gridTemplateAreas: [
      ["header", "header"],
      ["article", "sidebar"],
      ["footer", "footer"],
    ],
    selectedItemId: null,
  };
}

function makeSplitScreenPreset(): Partial<GridState> {
  return {
    columns: [
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
    ],
    rows: [{ id: makeTrackId(), value: 1, unit: "fr" }],
    gap: { row: 0, column: 0 },
    items: [
      {
        id: makeItemId(),
        label: "Left",
        color: ITEM_COLORS[0],
        gridColumnStart: 1,
        gridColumnEnd: 2,
        gridRowStart: 1,
        gridRowEnd: 2,
      },
      {
        id: makeItemId(),
        label: "Right",
        color: ITEM_COLORS[1],
        gridColumnStart: 2,
        gridColumnEnd: 3,
        gridRowStart: 1,
        gridRowEnd: 2,
      },
    ],
    gridTemplateAreas: null,
    selectedItemId: null,
  };
}

function makeHeroLandingPreset(): Partial<GridState> {
  return {
    columns: [
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
    ],
    rows: [
      { id: makeTrackId(), value: 0, unit: "auto" },
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 0, unit: "auto" },
    ],
    gap: { row: 16, column: 16 },
    items: [
      {
        id: makeItemId(),
        label: "Hero",
        color: ITEM_COLORS[0],
        gridColumnStart: 1,
        gridColumnEnd: 4,
        gridRowStart: 1,
        gridRowEnd: 2,
      },
      {
        id: makeItemId(),
        label: "Feature 1",
        color: ITEM_COLORS[1],
        gridColumnStart: 1,
        gridColumnEnd: 2,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Feature 2",
        color: ITEM_COLORS[2],
        gridColumnStart: 2,
        gridColumnEnd: 3,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Feature 3",
        color: ITEM_COLORS[3],
        gridColumnStart: 3,
        gridColumnEnd: 4,
        gridRowStart: 2,
        gridRowEnd: 3,
      },
      {
        id: makeItemId(),
        label: "Footer",
        color: ITEM_COLORS[4],
        gridColumnStart: 1,
        gridColumnEnd: 4,
        gridRowStart: 3,
        gridRowEnd: 4,
      },
    ],
    gridTemplateAreas: [
      ["hero", "hero", "hero"],
      ["feature-1", "feature-2", "feature-3"],
      ["footer", "footer", "footer"],
    ],
    selectedItemId: null,
  };
}

function makePricingPreset(): Partial<GridState> {
  const tiers = ["Basic", "Pro", "Enterprise"];
  return {
    columns: [
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
    ],
    rows: [{ id: makeTrackId(), value: 1, unit: "fr" }],
    gap: { row: 16, column: 16 },
    items: tiers.map((label, i) => ({
      id: makeItemId(),
      label,
      color: ITEM_COLORS[i],
      gridColumnStart: i + 1,
      gridColumnEnd: i + 2,
      gridRowStart: 1,
      gridRowEnd: 2,
    })),
    gridTemplateAreas: null,
    selectedItemId: null,
  };
}

function makeKanbanPreset(): Partial<GridState> {
  const columnsLabels = ["To Do", "In Progress", "Done"];
  return {
    columns: [
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
      { id: makeTrackId(), value: 1, unit: "fr" },
    ],
    rows: [{ id: makeTrackId(), value: 1, unit: "fr" }],
    gap: { row: 16, column: 16 },
    items: columnsLabels.map((label, i) => ({
      id: makeItemId(),
      label,
      color: ITEM_COLORS[i],
      gridColumnStart: i + 1,
      gridColumnEnd: i + 2,
      gridRowStart: 1,
      gridRowEnd: 2,
    })),
    gridTemplateAreas: null,
    selectedItemId: null,
  };
}

const PRESETS = {
  "holy-grail": makeHolyGrailPreset,
  "app-shell": makeAppShellPreset,
  dashboard: makeDashboardPreset,
  blog: makeBlogPreset,
  "split-screen": makeSplitScreenPreset,
  "hero-landing": makeHeroLandingPreset,
  pricing: makePricingPreset,
  kanban: makeKanbanPreset,
  gallery: makeGalleryPreset,
} as const;

// The fields that are both undoable and saved: the grid data, without the
// transient selection or the (stable) action functions.
function pickLayout(state: GridState) {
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

// Widened so `includes` accepts unknown saved values.
const UNITS: readonly unknown[] = TRACK_UNITS;
const ALIGNMENTS: readonly unknown[] = ALIGNMENT_VALUES;
const CONTENT_ALIGNMENTS: readonly unknown[] = CONTENT_ALIGNMENT_VALUES;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSize(value: unknown): boolean {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isTrackList(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.every(
      (t: unknown) =>
        isRecord(t) &&
        typeof t.id === "string" &&
        isSize(t.value) &&
        UNITS.includes(t.unit),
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
  return value === undefined || ALIGNMENTS.includes(value);
}

function isItem(value: unknown): boolean {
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

function isTemplateAreas(value: unknown): boolean {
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

function hasUniqueIds(entries: unknown[]): boolean {
  const ids = entries.map((entry) => (entry as { id: string }).id);
  return new Set(ids).size === ids.length;
}

/** Negative and non-finite sizes would produce invalid CSS; use 0. */
function toSize(value: number): number {
  return isSize(value) ? value : 0;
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
export function isGridLayout(value: unknown): boolean {
  return (
    isRecord(value) &&
    isTrackList(value.columns) &&
    isTrackList(value.rows) &&
    hasUniqueIds([
      ...(value.columns as unknown[]),
      ...(value.rows as unknown[]),
    ]) &&
    isRecord(value.gap) &&
    isSize(value.gap.row) &&
    isSize(value.gap.column) &&
    ALIGNMENTS.includes(value.justifyItems) &&
    ALIGNMENTS.includes(value.alignItems) &&
    CONTENT_ALIGNMENTS.includes(value.justifyContent) &&
    CONTENT_ALIGNMENTS.includes(value.alignContent) &&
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

// zundo's undo/redo bypass `persist`, so write the result out explicitly.
// Tracking is paused so that the write is not itself an undo step.
function saveLayout(): void {
  const { pause, resume } = useGridStore.temporal.getState();
  pause();
  useGridStore.setState({});
  resume();
}

// Explicitly typed holder for the temporal (undo/redo) store. Annotating it
// here — independent of `useGridStore` — lets the store's `undo`/`redo` actions
// reference it without a circular inference on the store's own type.
let temporalStore: {
  getState: () => { undo: () => void; redo: () => void };
};

export const useGridStore = create<GridStore>()(
  temporal(
    persist<GridStore, [["temporal", unknown]], [], GridLayout>(
      (set, get) => {
        /**
         * Reset / load a preset: always its own undo step, and no step at all
         * (just clear the selection) when the layout already matches.
         */
        const replaceLayout = (next: GridState) => {
          if (sameIgnoringIds(pickLayout(get()), pickLayout(next))) {
            set({ selectedItemId: null });
            undoGrouping.breakGroup();
            return;
          }
          undoGrouping.breakGroup();
          set(next);
          undoGrouping.breakGroup();
        };

        return {
          ...makeInitialState(),

          addColumn: (track) =>
            set((state) => ({
              columns: [
                ...state.columns,
                {
                  id: makeTrackId(),
                  value: track?.value ?? 1,
                  unit: track?.unit ?? "fr",
                },
              ],
            })),

          removeColumn: (id) =>
            set((state) => ({
              columns: state.columns.filter((c) => c.id !== id),
            })),

          addRow: (track) =>
            set((state) => ({
              rows: [
                ...state.rows,
                {
                  id: makeTrackId(),
                  value: track?.value ?? 1,
                  unit: track?.unit ?? "fr",
                },
              ],
            })),

          removeRow: (id) =>
            set((state) => ({
              rows: state.rows.filter((r) => r.id !== id),
            })),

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
                color: ITEM_COLORS[(num - 1) % ITEM_COLORS.length],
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

          updateAreaName: (row, col, name) =>
            set((state) => {
              if (!state.gridTemplateAreas) return state;
              const newAreas = state.gridTemplateAreas.map((r) => [...r]);
              newAreas[row][col] = name;
              return { gridTemplateAreas: newAreas };
            }),

          reset: () => replaceLayout(makeInitialState()),

          loadPreset: (preset) => {
            const factory = PRESETS[preset];
            replaceLayout({ ...makeInitialState(), ...factory() });
          },

          undo: () => {
            temporalStore.getState().undo();
            undoGrouping.breakGroup();
            saveLayout();
          },
          redo: () => {
            temporalStore.getState().redo();
            undoGrouping.breakGroup();
            saveLayout();
          },
        };
      },
      {
        name: "css-tools-grid-layout",
        version: 1,
        partialize: pickLayout,
        merge: (persisted, current) => {
          const repaired = repairLayout(persisted);
          if (!isGridLayout(repaired)) return current;
          const layout = pickLayout(repaired as GridState);
          seedIdCounters(layout);
          return { ...current, ...layout };
        },
      },
    ),
    {
      limit: 50,
      // Track only the grid data — not the transient selection or the
      // (stable) action functions — so selecting an item is not an undo step.
      // `state` is undefined while persist hydrates, before the store exists.
      partialize: (state) => state && pickLayout(state),
      // zundo records every set() unless told nothing changed. `pickLayout`
      // keeps arrays and objects by reference, so shallow comparison is enough.
      equality: shallow,
      handleSet: (record) => undoGrouping.handleSet(record),
    },
  ),
);

// Resolve the temporal store after `useGridStore` is fully typed.
temporalStore = useGridStore.temporal;
// Restoring a saved layout is not an undo step.
useGridStore.temporal.getState().clear();
// Nor does it start an undo group: the first real edit is always recorded.
undoGrouping.breakGroup();
