/** Every track unit, in the order the UI lists them. */
export const TRACK_UNITS = ["fr", "px", "%", "auto"] as const;
export type TrackUnit = (typeof TRACK_UNITS)[number];

export interface TrackDefinition {
  id: string;
  value: number;
  unit: TrackUnit;
}

/** Values for justify-items / align-items and the per-item self alignment. */
export const ALIGNMENT_VALUES = ["start", "end", "center", "stretch"] as const;
export type AlignmentValue = (typeof ALIGNMENT_VALUES)[number];

/** Values for justify-content / align-content: the alignments plus spacing. */
export const CONTENT_ALIGNMENT_VALUES = [
  ...ALIGNMENT_VALUES,
  "space-between",
  "space-around",
  "space-evenly",
] as const;
export type ContentAlignmentValue = (typeof CONTENT_ALIGNMENT_VALUES)[number];

export interface GridItem {
  id: string;
  label: string;
  color: string;
  gridColumnStart: number;
  gridColumnEnd: number;
  gridRowStart: number;
  gridRowEnd: number;
  justifySelf?: AlignmentValue;
  alignSelf?: AlignmentValue;
}

export interface GridState {
  columns: TrackDefinition[];
  rows: TrackDefinition[];
  gap: { row: number; column: number };
  justifyItems: AlignmentValue;
  alignItems: AlignmentValue;
  justifyContent: ContentAlignmentValue;
  alignContent: ContentAlignmentValue;
  items: GridItem[];
  selectedItemId: string | null;
  gridTemplateAreas: string[][] | null;
}

export type PresetKey =
  | "holy-grail"
  | "app-shell"
  | "dashboard"
  | "blog"
  | "split-screen"
  | "hero-landing"
  | "pricing"
  | "kanban"
  | "gallery";

/** Which track list an action works on. */
export type TrackType = "columns" | "rows";

interface GridActions {
  /** Appends a track (default `1fr`) to `type`. */
  addTrack: (type: TrackType, track?: Partial<TrackDefinition>) => void;
  /** Removes the track with `id` from `type`. */
  removeTrack: (type: TrackType, id: string) => void;
  addColumn: (track?: Partial<TrackDefinition>) => void;
  removeColumn: (id: string) => void;
  addRow: (track?: Partial<TrackDefinition>) => void;
  removeRow: (id: string) => void;
  updateTrack: (
    type: TrackType,
    id: string,
    update: Partial<TrackDefinition>,
  ) => void;
  setGap: (gap: Partial<GridState["gap"]>) => void;
  addItem: () => void;
  updateItem: (id: string, update: Partial<GridItem>) => void;
  removeItem: (id: string) => void;
  selectItem: (id: string | null) => void;
  setAlignment: <
    K extends "justifyItems" | "alignItems" | "justifyContent" | "alignContent",
  >(
    property: K,
    value: GridState[K],
  ) => void;
  setGridTemplateAreas: (areas: string[][] | null) => void;
  updateAreaName: (row: number, col: number, name: string) => void;
  reset: () => void;
  loadPreset: (preset: PresetKey) => void;
  undo: () => void;
  redo: () => void;
  /** End the current undo group: the next change becomes its own step. */
  breakUndoGroup: () => void;
}

export type GridStore = GridState & GridActions;
