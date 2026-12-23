import { create } from "zustand";
import { temporal } from "zundo";
import { persist } from "zustand/middleware";
import type {
  GridState,
  GridStore,
  TrackDefinition,
  GridItem,
} from "../types/grid";
import { ITEM_COLORS } from "../lib/itemColors";
import { maxIdNumber } from "../lib/idCounter";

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

const TRACK_UNITS: readonly unknown[] = ["fr", "px", "%", "auto"];
const ALIGNMENTS: readonly unknown[] = ["start", "end", "center", "stretch"];
const CONTENT_ALIGNMENTS: readonly unknown[] = [
  ...ALIGNMENTS,
  "space-between",
  "space-around",
  "space-evenly",
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isSize(value: unknown): boolean {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

function isTrackList(value: unknown): boolean {
  return (
    Array.isArray(value) &&
    value.length > 0 &&
    value.every(
      (t: unknown) =>
        isRecord(t) &&
        typeof t.id === "string" &&
        isSize(t.value) &&
        TRACK_UNITS.includes(t.unit),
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

function isTemplateAreas(value: unknown): boolean {
  return (
    value === null ||
    (Array.isArray(value) &&
      value.every(
        (row: unknown) =>
          Array.isArray(row) &&
          row.every((name: unknown) => typeof name === "string"),
      ))
  );
}

/** Whether saved data is a grid layout that is safe to restore. */
export function isGridLayout(value: unknown): boolean {
  return (
    isRecord(value) &&
    isTrackList(value.columns) &&
    isTrackList(value.rows) &&
    isRecord(value.gap) &&
    isSize(value.gap.row) &&
    isSize(value.gap.column) &&
    ALIGNMENTS.includes(value.justifyItems) &&
    ALIGNMENTS.includes(value.alignItems) &&
    CONTENT_ALIGNMENTS.includes(value.justifyContent) &&
    CONTENT_ALIGNMENTS.includes(value.alignContent) &&
    Array.isArray(value.items) &&
    value.items.every(isItem) &&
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
      (set) => ({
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
            [type]: state[type].map((t: TrackDefinition) =>
              t.id === id ? { ...t, ...update } : t,
            ),
          })),

        setGap: (gap) =>
          set((state) => ({
            gap: { ...state.gap, ...gap },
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
            items: state.items.map((item) =>
              item.id === id ? { ...item, ...update } : item,
            ),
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

        reset: () => set(makeInitialState()),

        loadPreset: (preset) => {
          const factory = PRESETS[preset];
          set({ ...makeInitialState(), ...factory() });
        },

        undo: () => {
          temporalStore.getState().undo();
          saveLayout();
        },
        redo: () => {
          temporalStore.getState().redo();
          saveLayout();
        },
      }),
      {
        name: "css-tools-grid-layout",
        version: 1,
        partialize: pickLayout,
        merge: (persisted, current) => {
          if (!isGridLayout(persisted)) return current;
          const layout = pickLayout(persisted as GridState);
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
    },
  ),
);

// Resolve the temporal store after `useGridStore` is fully typed.
temporalStore = useGridStore.temporal;
// Restoring a saved layout is not an undo step.
useGridStore.temporal.getState().clear();
