export type FlexDirection = "row" | "row-reverse" | "column" | "column-reverse";
export type FlexWrap = "nowrap" | "wrap" | "wrap-reverse";
export type FlexJustifyContent =
  | "flex-start"
  | "flex-end"
  | "center"
  | "space-between"
  | "space-around"
  | "space-evenly";
export type FlexAlignItems =
  "flex-start" | "flex-end" | "center" | "stretch" | "baseline";
export type FlexAlignContent =
  | "flex-start"
  | "flex-end"
  | "center"
  | "stretch"
  | "space-between"
  | "space-around"
  | "space-evenly";
export type FlexBasisUnit = "auto" | "px" | "%";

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
