import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { PersistOptions } from "zustand/middleware";
import { shallow } from "zustand/shallow";
import { temporal } from "zundo";
import {
  FLEX_ALIGN_CONTENT_VALUES,
  FLEX_ALIGN_ITEMS_VALUES,
  FLEX_BASIS_UNITS,
  FLEX_DIRECTIONS,
  FLEX_JUSTIFY_CONTENT_VALUES,
  FLEX_WRAPS,
} from "../types/flex";
import type {
  FlexBasis,
  FlexItem,
  FlexPresetKey,
  FlexState,
  FlexStore,
} from "../types/flex";
import { ITEM_COLORS } from "../lib/itemColors";
import { maxIdNumber } from "../lib/idCounter";
import { createUndoGrouping, sameIgnoringIds } from "../lib/undoGrouping";
import {
  hasUniqueIds,
  isOneOf,
  isRecord,
  isSize,
  toSize,
} from "../lib/validate";

const undoGrouping = createUndoGrouping();

/** The undoable and saved part of the state: everything but the selection. */
type FlexLayout = Omit<FlexState, "selectedItemId">;

const STORAGE_KEY = "css-tools-flex-layout";
const ID_PREFIX = "flex-item-";

let itemCounter = 0;

function makeItemId(): string {
  return `${ID_PREFIX}${++itemCounter}`;
}

/** A new item; `index` picks the palette colour. Defaults to `flex: 0 1 auto`. */
function makeItem(
  label: string,
  index: number,
  grow = 0,
  shrink = 1,
  basis: FlexBasis = { value: 0, unit: "auto" },
): FlexItem {
  return {
    id: makeItemId(),
    label,
    color: ITEM_COLORS[index % ITEM_COLORS.length],
    grow,
    shrink,
    basis,
    order: 0,
  };
}

function makeItems(
  labels: readonly string[],
  grow?: number,
  shrink?: number,
  basis?: FlexBasis,
): FlexItem[] {
  return labels.map((label, i) =>
    makeItem(label, i, grow, shrink, basis && { ...basis }),
  );
}

function makeInitialState(): FlexState {
  return {
    direction: "row",
    wrap: "nowrap",
    justifyContent: "flex-start",
    alignItems: "stretch",
    alignContent: "stretch",
    gap: { row: 8, column: 8 },
    items: makeItems(["Item 1", "Item 2", "Item 3"]),
    selectedItemId: null,
  };
}

const PRESETS: Record<FlexPresetKey, () => Partial<FlexState>> = {
  "flex-navbar": () => ({
    justifyContent: "space-between",
    alignItems: "center",
    items: makeItems(["Logo", "Links", "Sign in"]),
  }),
  "flex-centered": () => ({
    justifyContent: "center",
    alignItems: "center",
    items: makeItems(["Card"], 0, 1, { value: 300, unit: "px" }),
  }),
  "flex-card-wrap": () => ({
    wrap: "wrap",
    gap: { row: 16, column: 16 },
    items: makeItems(
      ["Card 1", "Card 2", "Card 3", "Card 4", "Card 5", "Card 6"],
      1,
      1,
      { value: 160, unit: "px" },
    ),
  }),
  "flex-sidebar": () => ({
    items: [
      makeItem("Sidebar", 0, 0, 0, { value: 240, unit: "px" }),
      makeItem("Main", 1, 1, 1, { value: 0, unit: "px" }),
    ],
  }),
  "flex-equal-columns": () => ({
    gap: { row: 16, column: 16 },
    items: makeItems(["Column 1", "Column 2", "Column 3"], 1, 1, {
      value: 0,
      unit: "px",
    }),
  }),
};

/** `order` is an integer and may be negative. `|| 0` also normalises `-0`. */
function toOrder(value: number): number {
  return Number.isFinite(value) ? Math.trunc(value) || 0 : 0;
}

function applyUpdate(
  item: FlexItem,
  update: Partial<Omit<FlexItem, "id">>,
): FlexItem {
  const basis = update.basis ?? item.basis;
  const next: FlexItem = {
    ...item,
    ...update,
    label: update.label ?? item.label,
    color: update.color ?? item.color,
    grow: toSize(update.grow ?? item.grow),
    shrink: toSize(update.shrink ?? item.shrink),
    basis: { value: toSize(basis.value), unit: basis.unit },
    order: toOrder(update.order ?? item.order),
  };
  // "No alignSelf" is an absent key, so clearing an unset one changes nothing.
  if (next.alignSelf === undefined) delete next.alignSelf;
  const unchanged =
    shallow({ ...item, basis: null }, { ...next, basis: null }) &&
    shallow(item.basis, next.basis);
  return unchanged ? item : next;
}

function isFlexItem(value: unknown): boolean {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.label === "string" &&
    typeof value.color === "string" &&
    isSize(value.grow) &&
    isSize(value.shrink) &&
    isRecord(value.basis) &&
    isSize(value.basis.value) &&
    isOneOf(value.basis.unit, FLEX_BASIS_UNITS) &&
    Number.isInteger(value.order) &&
    (value.alignSelf === undefined ||
      isOneOf(value.alignSelf, FLEX_ALIGN_ITEMS_VALUES))
  );
}

/** True when `value` (typically parsed from storage) is a usable layout. */
export function isFlexLayout(value: unknown): value is FlexLayout {
  return (
    isRecord(value) &&
    isOneOf(value.direction, FLEX_DIRECTIONS) &&
    isOneOf(value.wrap, FLEX_WRAPS) &&
    isOneOf(value.justifyContent, FLEX_JUSTIFY_CONTENT_VALUES) &&
    isOneOf(value.alignItems, FLEX_ALIGN_ITEMS_VALUES) &&
    isOneOf(value.alignContent, FLEX_ALIGN_CONTENT_VALUES) &&
    isRecord(value.gap) &&
    isSize(value.gap.row) &&
    isSize(value.gap.column) &&
    Array.isArray(value.items) &&
    value.items.every(isFlexItem) &&
    hasUniqueIds(value.items)
  );
}

/**
 * Fixes out-of-range numbers in saved data the way the actions would, so one bad
 * value does not discard the layout. Anything of the wrong type is left as is
 * for `isFlexLayout` to reject.
 */
function repairNumbers(value: unknown): unknown {
  if (!isRecord(value)) return value;
  const fix = (n: unknown, repair: (n: number) => number): unknown =>
    typeof n === "number" ? repair(n) : n;
  const { gap, items } = value;
  return {
    ...value,
    gap: isRecord(gap)
      ? { row: fix(gap.row, toSize), column: fix(gap.column, toSize) }
      : gap,
    items: Array.isArray(items)
      ? items.map((item: unknown) => {
          if (!isRecord(item)) return item;
          const { basis } = item;
          return {
            ...item,
            grow: fix(item.grow, toSize),
            shrink: fix(item.shrink, toSize),
            basis: isRecord(basis)
              ? { ...basis, value: fix(basis.value, toSize) }
              : basis,
            order: fix(item.order, toOrder),
          };
        })
      : items,
  };
}

/** Picks the layout fields by name, so unknown saved keys never reach the store. */
function toLayout(state: FlexLayout): FlexLayout {
  return {
    direction: state.direction,
    wrap: state.wrap,
    justifyContent: state.justifyContent,
    alignItems: state.alignItems,
    alignContent: state.alignContent,
    gap: state.gap,
    items: state.items,
  };
}

const persistOptions: PersistOptions<FlexStore, FlexLayout> = {
  name: STORAGE_KEY,
  version: 1,
  partialize: toLayout,
  merge: (persisted, current) => {
    const layout = repairNumbers(persisted);
    if (!isFlexLayout(layout)) return current;
    itemCounter = maxIdNumber(
      layout.items.map((item) => item.id),
      ID_PREFIX,
    );
    return { ...current, ...toLayout(layout) };
  },
};

// zundo's undo/redo bypass `persist`, so write the result out explicitly.
// Tracking is paused so that the write is not itself an undo step.
function saveLayout(): void {
  const { pause, resume } = useFlexStore.temporal.getState();
  pause();
  useFlexStore.setState({});
  resume();
}

// Explicitly typed holder, as in gridStore.ts: lets `undo`/`redo` reference the
// temporal store without a circular inference on the store's own type.
let temporalStore: {
  getState: () => { undo: () => void; redo: () => void };
};

export const useFlexStore = create<FlexStore>()(
  temporal(
    persist((set, get) => {
      /**
       * Reset / load a preset: always its own undo step, and no step at all
       * (just clear the selection) when the layout already matches.
       */
      const replaceLayout = (next: FlexState) => {
        if (sameIgnoringIds(toLayout(get()), toLayout(next))) {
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

        setContainer: (property, value) => set({ [property]: value }),

        setGap: (gap) =>
          set((state) => {
            const next = {
              row: toSize(gap.row ?? state.gap.row),
              column: toSize(gap.column ?? state.gap.column),
            };
            return shallow(state.gap, next) ? state : { gap: next };
          }),

        addItem: () =>
          set((state) => {
            const index = state.items.length;
            return {
              items: [...state.items, makeItem(`Item ${index + 1}`, index)],
            };
          }),

        updateItem: (id, update) =>
          set((state) => {
            const items = state.items.map((item) =>
              item.id === id ? applyUpdate(item, update) : item,
            );
            return shallow(state.items, items) ? state : { items };
          }),

        removeItem: (id) =>
          set((state) => {
            if (!state.items.some((item) => item.id === id)) return state;
            return {
              items: state.items.filter((item) => item.id !== id),
              selectedItemId:
                state.selectedItemId === id ? null : state.selectedItemId,
            };
          }),

        moveItem: (fromIndex, toIndex) => {
          const { items } = useFlexStore.getState();
          const inRange = (i: number) =>
            Number.isInteger(i) && i >= 0 && i < items.length;
          if (!inRange(fromIndex) || !inRange(toIndex)) return;
          if (fromIndex === toIndex) return;
          const next = [...items];
          const [moved] = next.splice(fromIndex, 1);
          next.splice(toIndex, 0, moved);
          set({ items: next });
        },

        selectItem: (id) => set({ selectedItemId: id }),

        reset: () => replaceLayout(makeInitialState()),

        loadPreset: (preset) =>
          replaceLayout({ ...makeInitialState(), ...PRESETS[preset]() }),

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
    }, persistOptions),
    {
      limit: 50,
      // Selection is transient, so it is left out of history. The guard is for
      // hydration: persist restores while the store is still being created, when
      // zundo sees no state yet. Without it persist swallows a TypeError.
      partialize: (state) => state && toLayout(state),
      // zundo records every set() unless told nothing changed. `toLayout`
      // keeps `items` and `gap` by reference, so shallow comparison is enough.
      equality: shallow,
      handleSet: (record) => undoGrouping.handleSet(record),
    },
  ),
);

temporalStore = useFlexStore.temporal;

// Restoring a saved layout must not be an undo step.
useFlexStore.temporal.getState().clear();
// Nor does it start an undo group: the first real edit is always recorded.
undoGrouping.breakGroup();
