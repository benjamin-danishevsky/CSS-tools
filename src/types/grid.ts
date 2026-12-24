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

/** The four container alignment properties of a grid. */
export type AlignmentProperty =
  "justifyItems" | "alignItems" | "justifyContent" | "alignContent";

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
