/** The page layout tree: a root container whose items may hold one more. */
import type { FlexItem, FlexState } from "./flex";
import type { GridItem, GridState } from "./grid";

export type ContainerKind = "grid" | "flex";

export type GridSettings = Omit<GridState, "items" | "selectedItemId">;
export type FlexSettings = Omit<FlexState, "items" | "selectedItemId">;

export interface GridItemNode extends GridItem {
  inner?: Container;
}

export interface FlexItemNode extends FlexItem {
  inner?: Container;
}

export type GridContainer = { kind: "grid" } & GridSettings & {
    items: GridItemNode[];
  };

export type FlexContainer = { kind: "flex" } & FlexSettings & {
    items: FlexItemNode[];
  };

export type Container = GridContainer | FlexContainer;

export type ItemNode = GridItemNode | FlexItemNode;

/** null = the page root; otherwise the id of the root item whose `inner` is meant. */
export type Level = string | null;

/** How many containers deep the root's items may nest. */
export const MAX_NESTING_DEPTH = 1;
