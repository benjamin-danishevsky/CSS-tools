/**
 * One page of the editor (grid or flex): a layout tree whose root items may
 * hold one inner container. `createPageStore` is instantiated once per page
 * (see pages.ts), so each page has its own undo history and undo grouping.
 *
 * Layout actions apply a pure `containerOps` function to the active container:
 * the root at page level, or the entered item's `inner` when drilled in.
 */
import { create } from "zustand";
import type { StoreApi, UseBoundStore } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { StateStorage } from "zustand/middleware";
import { temporal } from "zundo";
import type { TemporalState } from "zundo";
import type { FlexContainerProperty, FlexItem, FlexState } from "../types/flex";
import type {
  AlignmentProperty,
  GridItem,
  GridState,
  TrackDefinition,
  TrackType,
} from "../types/grid";
import type { Container, ContainerKind, Level } from "../types/layout";
import * as ops from "../lib/containerOps";
import { createIdSource } from "../lib/idCounter";
import { loadPage } from "../lib/layoutPersistence";
import {
  initialContainer,
  isFlexPresetKey,
  presetContainer,
} from "../lib/presets";
import type { AnyPresetKey } from "../lib/presets";
import {
  activeContainer,
  canHaveInner,
  collectIds,
  findRootItem,
  setInner,
  updateContainerAt,
} from "../lib/tree";
import { createUndoGrouping, sameIgnoringIds } from "../lib/undoGrouping";
import { finishInit, saveLayout, temporalOptions } from "./storeHelpers";

// Store shape: the state, then the actions that change it.
export interface PageState {
  root: Container;
  /** Level of the most recent layout change. Undoable (part of history), never saved. */
  editLevel: Level;
  /** Container being edited; null = page level. Not undoable, not saved. */
  editingItemId: Level;
  selectedItemId: string | null; // not undoable, not saved
}

export interface PageActions {
  // Both kinds — act on the active container
  setGap(gap: Partial<{ row: number; column: number }>): void;
  addItem(): void;
  removeItem(id: string): void;
  selectItem(id: string | null): void;
  // Grid only — no-op unless the active container is a grid
  addTrack(type: TrackType, track?: Partial<TrackDefinition>): void;
  removeTrack(type: TrackType, id: string): void;
  addColumn(track?: Partial<TrackDefinition>): void;
  removeColumn(id: string): void;
  addRow(track?: Partial<TrackDefinition>): void;
  removeRow(id: string): void;
  updateTrack(
    type: TrackType,
    id: string,
    update: Partial<TrackDefinition>,
  ): void;
  updateGridItem(id: string, update: Partial<Omit<GridItem, "id">>): void;
  setAlignment<K extends AlignmentProperty>(
    property: K,
    value: GridState[K],
  ): void;
  setGridTemplateAreas(areas: string[][] | null): void;
  updateAreaName(row: number, col: number, name: string): void;
  // Flex only — no-op unless the active container is flex
  setContainer<K extends FlexContainerProperty>(
    property: K,
    value: FlexState[K],
  ): void;
  updateFlexItem(id: string, update: Partial<Omit<FlexItem, "id">>): void;
  moveItem(from: number, to: number): void;
  // Level-aware
  reset(): void;
  loadPreset(key: AnyPresetKey): void;
  // Nesting
  enterItem(id: string): void;
  exitItem(): void;
  makeContainer(itemId: string, kind: ContainerKind): void;
  removeContainer(itemId: string): void;
  // History
  undo(): void;
  redo(): void;
  /** End the current undo group: the next change becomes its own step. */
  breakUndoGroup(): void;
}

export type PageStore = PageState & PageActions;

// What differs between the grid page and the flex page.
export interface PageStoreConfig {
  kind: ContainerKind;
  storageKey: string;
  legacyKey: string;
  idPrefix: { item: string; track: string };
}

/** The undoable part of the state. */
type PageHistory = Pick<PageState, "root" | "editLevel">;

/** The saved part of the state. */
type SavedPage = Pick<PageState, "root">;

/** The bound store: a zustand hook with getState/setState plus zundo's `.temporal`. */
export type PageStoreApi = UseBoundStore<StoreApi<PageStore>> & {
  temporal: StoreApi<TemporalState<PageHistory>>;
};

// Undo tracks only the layout and the level it changed at.
const pickHistory = (state: PageState): PageHistory => ({
  root: state.root,
  editLevel: state.editLevel,
});

// Read a layout saved under the old key; null if storage is unavailable.
function readLegacy(key: string): string | null {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

/**
 * localStorage for `persist`, except that a saved value which is not JSON
 * reads as missing. zustand would otherwise throw before `merge` runs, and
 * the page would skip the legacy fallback.
 */
function readableLocalStorage(): StateStorage {
  // Touch localStorage here: if it is unavailable, createJSONStorage catches
  // the error and persist runs without storage, as with the default.
  const storage = localStorage;
  return {
    getItem: (name) => {
      const raw = storage.getItem(name);
      if (raw === null) return null;
      try {
        JSON.parse(raw);
        return raw;
      } catch {
        return null;
      }
    },
    setItem: (name, value) => storage.setItem(name, value),
    removeItem: (name) => storage.removeItem(name),
  };
}

export function createPageStore(config: PageStoreConfig): PageStoreApi {
  // Per-page id counters, undo grouping and default layout.
  const { kind, storageKey, legacyKey, idPrefix } = config;
  const ids = createIdSource(idPrefix);
  const undoGrouping = createUndoGrouping();
  const makeDefault = () => initialContainer(kind, ids);

  const store: PageStoreApi = create<PageStore>()(
    temporal(
      persist<PageStore, [["temporal", unknown]], [], SavedPage>(
        (set, get) => {
          // Internal helpers shared by the actions below.
          /**
           * Record a real layout change made at `level`. An undo group never
           * spans two levels, so a level switch starts a new group.
           *
           * While undo tracking is paused (a track resize in progress) the
           * change is not an undo step, so the level is left alone: the next
           * tracked change, or the next undo, still sees the real last level.
           */
          const commit = (
            root: Container,
            level: Level,
            extra?: Partial<PageState>,
          ) => {
            if (!store.temporal.getState().isTracking) {
              set({ root, ...extra });
              return;
            }
            if (get().editLevel !== level) undoGrouping.breakGroup();
            set({ root, editLevel: level, ...extra });
          };

          /** Apply `fn` to the active container; set nothing on a no-op. */
          const apply = (
            fn: (c: Container) => Container,
            extra?: (state: PageState) => Partial<PageState>,
          ) => {
            const state = get();
            const next = updateContainerAt(state.root, state.editingItemId, fn);
            if (next === state.root) return;
            commit(next, state.editingItemId, extra?.(state));
          };

          /** Reset / preset: always its own undo step, at the current level. */
          const replaceActive = (next: Container) => {
            const { root, editingItemId } = get();
            const current = activeContainer(root, editingItemId);
            if (!current) return;
            if (sameIgnoringIds(current, next)) {
              set({ selectedItemId: null });
              undoGrouping.breakGroup();
              return;
            }
            undoGrouping.breakGroup();
            commit(
              updateContainerAt(root, editingItemId, () => next),
              editingItemId,
              {
                selectedItemId: null,
              },
            );
            undoGrouping.breakGroup();
          };

          /**
           * After undo/redo: show the level that changed, if that container
           * still exists, and keep the selection only if it is there.
           */
          const moveViewTo = (level: Level) => {
            const { root, selectedItemId } = get();
            const editingItemId =
              level !== null && findRootItem(root, level)?.inner ? level : null;
            const container = activeContainer(root, editingItemId);
            const keep =
              selectedItemId !== null &&
              container !== null &&
              container.items.some((item) => item.id === selectedItemId);
            set({
              editingItemId,
              selectedItemId: keep ? selectedItemId : null,
            });
          };

          // Initial state and actions.
          return {
            // Placeholder until `merge` loads the page; its ids come from a
            // throwaway source so the real counters start clean.
            root: initialContainer(kind, createIdSource(idPrefix)),
            editLevel: null,
            editingItemId: null,
            selectedItemId: null,

            // Actions for both kinds: gap, items and selection.
            setGap: (gap) => apply((c) => ops.setGap(c, gap)),
            addItem: () => apply((c) => ops.addItem(c, ids)),
            removeItem: (id) =>
              apply(
                (c) => ops.removeItem(c, id),
                (state) =>
                  state.selectedItemId === id ? { selectedItemId: null } : {},
              ),
            selectItem: (id) => set({ selectedItemId: id }),

            // Track, alignment and named-area actions (grid only).
            addTrack: (type, track) =>
              apply((c) => ops.addTrack(c, type, ids, track)),
            removeTrack: (type, id) =>
              apply((c) => ops.removeTrack(c, type, id)),
            addColumn: (track) => get().addTrack("columns", track),
            removeColumn: (id) => get().removeTrack("columns", id),
            addRow: (track) => get().addTrack("rows", track),
            removeRow: (id) => get().removeTrack("rows", id),
            updateTrack: (type, id, update) =>
              apply((c) => ops.updateTrack(c, type, id, update)),
            updateGridItem: (id, update) =>
              apply((c) => ops.updateGridItem(c, id, update)),
            setAlignment: (property, value) =>
              apply((c) => ops.setAlignment(c, property, value)),
            setGridTemplateAreas: (areas) =>
              apply((c) => ops.setGridTemplateAreas(c, areas)),
            updateAreaName: (row, col, name) =>
              apply((c) => ops.updateAreaName(c, row, col, name)),

            // Flex container and item actions (flex only).
            setContainer: (property, value) =>
              apply((c) => ops.setFlexProperty(c, property, value)),
            updateFlexItem: (id, update) =>
              apply((c) => ops.updateFlexItem(c, id, update)),
            moveItem: (from, to) => apply((c) => ops.moveItem(c, from, to)),

            // Reset and presets: replace the active container.
            reset: () => {
              const { root, editingItemId } = get();
              const current = activeContainer(root, editingItemId);
              if (!current) return;
              replaceActive(initialContainer(current.kind, ids));
            },
            loadPreset: (key) => {
              const { root, editingItemId } = get();
              const current = activeContainer(root, editingItemId);
              const presetKind: ContainerKind = isFlexPresetKey(key)
                ? "flex"
                : "grid";
              if (!current || current.kind !== presetKind) return;
              replaceActive(presetContainer(key, ids));
            },

            // Nesting: drill in and out, add or remove an inner layout.
            enterItem: (id) => {
              if (!canHaveInner(get().root, id)) return;
              set({ editingItemId: id, selectedItemId: null });
            },
            exitItem: () => {
              const exited = get().editingItemId;
              if (exited === null) return;
              set({ editingItemId: null, selectedItemId: exited });
            },
            makeContainer: (itemId, innerKind) => {
              const { root } = get();
              if (!canHaveInner(root, itemId)) return;
              if (findRootItem(root, itemId)?.inner) return;
              commit(
                setInner(root, itemId, initialContainer(innerKind, ids)),
                null,
              );
            },
            removeContainer: (itemId) => {
              const { root } = get();
              if (!findRootItem(root, itemId)?.inner) return;
              commit(setInner(root, itemId, undefined), null);
            },

            // Undo history: undo and redo also move the view and save the layout.
            // Nothing to undo or redo: no step, no view move, no selection change.
            undo: () => {
              if (store.temporal.getState().pastStates.length === 0) return;
              const level = get().editLevel;
              store.temporal.getState().undo();
              undoGrouping.breakGroup();
              moveViewTo(level);
              saveLayout(store);
            },
            redo: () => {
              if (store.temporal.getState().futureStates.length === 0) return;
              store.temporal.getState().redo();
              undoGrouping.breakGroup();
              moveViewTo(get().editLevel);
              saveLayout(store);
            },
            breakUndoGroup: () => undoGrouping.breakGroup(),
          };
        },
        // Saving: storage key, version, what is saved, and loading a saved page.
        {
          name: storageKey,
          storage: createJSONStorage(readableLocalStorage),
          version: 1,
          // Without `migrate`, zustand discards saved state whose version
          // differs. `merge` validates whatever comes back, so passing it
          // through is safe. A version bump that changes the saved shape
          // needs a real migration here.
          migrate: (persisted) => persisted as SavedPage,
          partialize: (state) => ({ root: state.root }),
          // zustand 5 also calls `merge(undefined, current)` when the key is
          // missing, so this covers the legacy migration and the default page.
          merge: (persisted, current) => {
            const root = loadPage(
              kind,
              persisted,
              readLegacy(legacyKey),
              makeDefault,
            );
            ids.seed(collectIds(root));
            return { ...current, root };
          },
        },
      ),
      // Undo settings: what is tracked and how quick edits group.
      temporalOptions<PageStore, PageHistory>(pickHistory, undoGrouping),
    ),
  );

  // If storage was unavailable, `merge` never ran and the placeholder stays:
  // move the counters past its ids so none is handed out twice.
  ids.seed(collectIds(store.getState().root));
  finishInit(store, undoGrouping);
  return store;
}
