import type { FlexItem, FlexState } from "../../src/types/flex";

/** An item with `flex: 0 1 auto`. */
export function makeFlexItem(overrides: Partial<FlexItem> = {}): FlexItem {
  return {
    id: "i1",
    label: "Item 1",
    color: "#000000",
    grow: 0,
    shrink: 1,
    basis: { value: 0, unit: "auto" },
    order: 0,
    ...overrides,
  };
}

/** A default row container with 8px gaps and one default item. */
export function makeFlexState(overrides: Partial<FlexState> = {}): FlexState {
  return {
    direction: "row",
    wrap: "nowrap",
    justifyContent: "flex-start",
    alignItems: "stretch",
    alignContent: "stretch",
    gap: { row: 8, column: 8 },
    items: [makeFlexItem()],
    selectedItemId: null,
    ...overrides,
  };
}
