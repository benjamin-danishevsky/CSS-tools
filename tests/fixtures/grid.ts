import type { GridItem, GridState, TrackDefinition } from "../../src/types/grid";

/** A `1fr` track with id `t1`. */
export function makeTrack(
  overrides: Partial<TrackDefinition> = {},
): TrackDefinition {
  return { id: "t1", value: 1, unit: "fr", ...overrides };
}

/** An item filling the first cell. */
export function makeGridItem(overrides: Partial<GridItem> = {}): GridItem {
  return {
    id: "i1",
    label: "Item 1",
    color: "#6c5ce7",
    gridColumnStart: 1,
    gridColumnEnd: 2,
    gridRowStart: 1,
    gridRowEnd: 2,
    ...overrides,
  };
}

/** An empty 3x3 grid of `1fr` tracks (`c1`-`c3`, `r1`-`r3`) with 8px gaps. */
export function makeGridState(overrides: Partial<GridState> = {}): GridState {
  const tracks = (prefix: string) =>
    [1, 2, 3].map((n) => makeTrack({ id: `${prefix}${n}` }));
  return {
    columns: tracks("c"),
    rows: tracks("r"),
    gap: { row: 8, column: 8 },
    justifyItems: "stretch",
    alignItems: "stretch",
    justifyContent: "stretch",
    alignContent: "stretch",
    items: [],
    selectedItemId: null,
    gridTemplateAreas: null,
    ...overrides,
  };
}
