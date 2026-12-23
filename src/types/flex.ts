/** Each union's values, in the order the UI lists them. */
export const FLEX_DIRECTIONS = [
  "row",
  "row-reverse",
  "column",
  "column-reverse",
] as const;
export type FlexDirection = (typeof FLEX_DIRECTIONS)[number];

export const FLEX_WRAPS = ["nowrap", "wrap", "wrap-reverse"] as const;
export type FlexWrap = (typeof FLEX_WRAPS)[number];

export const FLEX_JUSTIFY_CONTENT_VALUES = [
  "flex-start",
  "flex-end",
  "center",
  "space-between",
  "space-around",
  "space-evenly",
] as const;
export type FlexJustifyContent = (typeof FLEX_JUSTIFY_CONTENT_VALUES)[number];

/** Values for align-items, and for an item's align-self. */
export const FLEX_ALIGN_ITEMS_VALUES = [
  "flex-start",
  "flex-end",
  "center",
  "stretch",
  "baseline",
] as const;
export type FlexAlignItems = (typeof FLEX_ALIGN_ITEMS_VALUES)[number];

export const FLEX_ALIGN_CONTENT_VALUES = [
  "flex-start",
  "flex-end",
  "center",
  "stretch",
  "space-between",
  "space-around",
  "space-evenly",
] as const;
export type FlexAlignContent = (typeof FLEX_ALIGN_CONTENT_VALUES)[number];

export const FLEX_BASIS_UNITS = ["auto", "px", "%"] as const;
export type FlexBasisUnit = (typeof FLEX_BASIS_UNITS)[number];

export interface FlexBasis {
  value: number;
  unit: FlexBasisUnit;
}

export interface FlexItem {
  id: string;
  label: string;
  color: string;
  grow: number;
  shrink: number;
  basis: FlexBasis;
  order: number;
  alignSelf?: FlexAlignItems;
}

export interface FlexState {
  direction: FlexDirection;
  wrap: FlexWrap;
  justifyContent: FlexJustifyContent;
  alignItems: FlexAlignItems;
  alignContent: FlexAlignContent;
  gap: { row: number; column: number };
  items: FlexItem[];
  selectedItemId: string | null;
}

export type FlexContainerProperty =
  "direction" | "wrap" | "justifyContent" | "alignItems" | "alignContent";

export type FlexPresetKey =
  | "flex-navbar"
  | "flex-centered"
  | "flex-card-wrap"
  | "flex-sidebar"
  | "flex-equal-columns";

export interface FlexActions {
  setContainer: <K extends FlexContainerProperty>(
    property: K,
    value: FlexState[K],
  ) => void;
  setGap: (gap: Partial<FlexState["gap"]>) => void;
  addItem: () => void;
  updateItem: (id: string, update: Partial<Omit<FlexItem, "id">>) => void;
  removeItem: (id: string) => void;
  moveItem: (fromIndex: number, toIndex: number) => void;
  selectItem: (id: string | null) => void;
  reset: () => void;
  loadPreset: (preset: FlexPresetKey) => void;
  undo: () => void;
  redo: () => void;
}

export type FlexStore = FlexState & FlexActions;
