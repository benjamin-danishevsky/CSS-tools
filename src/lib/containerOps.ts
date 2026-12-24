/**
 * Pure layout operations on a `Container`, so they apply to the page root and
 * to an item's inner container alike. Each one returns its input object when
 * nothing changes, which lets zundo's shallow `equality` skip the undo step.
 * Grid-only operations ignore a flex container, and flex-only ones a grid.
 * Updates spread the current item, so its `inner` container is kept.
 */
import { shallow } from "zustand/shallow";
import type {
  FlexBasis,
  FlexContainerProperty,
  FlexItem,
  FlexState,
} from "../types/flex";
import type {
  AlignmentProperty,
  GridItem,
  GridState,
  TrackDefinition,
  TrackType,
} from "../types/grid";
import type {
  Container,
  FlexContainer,
  FlexItemNode,
  GridContainer,
  GridItemNode,
} from "../types/layout";
import type { IdSource } from "./idCounter";
import { paletteColor } from "./itemColors";
import {
  AREA_NAME,
  keepIfSame,
  toLine,
  toLineSpan,
  toOrder,
  updateById,
} from "./layoutValues";
import { toSize } from "./validate";

/** A `[start, end]` pair of grid lines. */
export type LineSpan = readonly [start: number, end: number];

// Build new items, each with a fresh id and a palette colour.
/**
 * A new grid item. `index` picks the palette colour; the spans are the column
 * and row lines it occupies. `extras` adds optional fields such as alignment.
 */
export function newGridItem(
  ids: IdSource,
  label: string,
  index: number,
  [gridColumnStart, gridColumnEnd]: LineSpan = [1, 2],
  [gridRowStart, gridRowEnd]: LineSpan = [1, 2],
  extras?: Pick<GridItem, "justifySelf" | "alignSelf">,
): GridItemNode {
  return {
    id: ids.item(),
    label,
    color: paletteColor(index),
    gridColumnStart,
    gridColumnEnd,
    gridRowStart,
    gridRowEnd,
    ...extras,
  };
}

/** A new flex item; `index` picks the palette colour. Defaults to `0 1 auto`. */
export function newFlexItem(
  ids: IdSource,
  label: string,
  index: number,
  grow = 0,
  shrink = 1,
  basis: FlexBasis = { value: 0, unit: "auto" },
): FlexItemNode {
  return {
    id: ids.item(),
    label,
    color: paletteColor(index),
    grow,
    shrink,
    basis,
    order: 0,
  };
}

// Apply a change only to the matching container kind; return others as is.
function onGrid(
  c: Container,
  change: (grid: GridContainer) => GridContainer,
): Container {
  return c.kind === "grid" ? change(c) : c;
}

function onFlex(
  c: Container,
  change: (flex: FlexContainer) => FlexContainer,
): Container {
  return c.kind === "flex" ? change(c) : c;
}

// Both kinds.

// Gap, and adding or removing items.
export function setGap(
  c: Container,
  gap: Partial<{ row: number; column: number }>,
): Container {
  const next = keepIfSame(c.gap, {
    row: toSize(gap.row ?? c.gap.row),
    column: toSize(gap.column ?? c.gap.column),
  });
  return next === c.gap ? c : { ...c, gap: next };
}

export function addItem(c: Container, ids: IdSource): Container {
  const index = c.items.length;
  const label = `Item ${index + 1}`;
  return c.kind === "grid"
    ? { ...c, items: [...c.items, newGridItem(ids, label, index)] }
    : { ...c, items: [...c.items, newFlexItem(ids, label, index)] };
}

export function removeItem(c: Container, id: string): Container {
  if (!c.items.some((item) => item.id === id)) return c;
  const keep = (item: { id: string }) => item.id !== id;
  return c.kind === "grid"
    ? { ...c, items: c.items.filter(keep) }
    : { ...c, items: c.items.filter(keep) };
}

// Grid only.

// Tracks: add, remove and update a column or row.
/** Appends a track (default `1fr`) to `type`. */
export function addTrack(
  c: Container,
  type: TrackType,
  ids: IdSource,
  track?: Partial<TrackDefinition>,
): Container {
  return onGrid(c, (grid) => ({
    ...grid,
    [type]: [
      ...grid[type],
      {
        id: ids.track(),
        value: track?.value ?? 1,
        unit: track?.unit ?? "fr",
      },
    ],
  }));
}

export function removeTrack(
  c: Container,
  type: TrackType,
  id: string,
): Container {
  return onGrid(c, (grid) =>
    grid[type].some((t) => t.id === id)
      ? { ...grid, [type]: grid[type].filter((t) => t.id !== id) }
      : grid,
  );
}

export function updateTrack(
  c: Container,
  type: TrackType,
  id: string,
  update: Partial<TrackDefinition>,
): Container {
  return onGrid(c, (grid) => {
    const tracks = updateById(grid[type], id, (t) => {
      const next = { ...t, ...update };
      return { ...next, value: toSize(next.value) };
    });
    return tracks === grid[type] ? grid : { ...grid, [type]: tracks };
  });
}

// Item placement and self-alignment.
export function updateGridItem(
  c: Container,
  id: string,
  update: Partial<Omit<GridItem, "id">>,
): Container {
  return onGrid(c, (grid) => {
    const items = updateById(grid.items, id, (item) => {
      const next = { ...item, ...update };
      [next.gridColumnStart, next.gridColumnEnd] = toLineSpan(
        toLine(next.gridColumnStart, item.gridColumnStart),
        toLine(next.gridColumnEnd, item.gridColumnEnd),
      );
      [next.gridRowStart, next.gridRowEnd] = toLineSpan(
        toLine(next.gridRowStart, item.gridRowStart),
        toLine(next.gridRowEnd, item.gridRowEnd),
      );
      // "No self-alignment" is an absent key, so clearing an unset one
      // changes nothing.
      if (next.justifySelf === undefined) delete next.justifySelf;
      if (next.alignSelf === undefined) delete next.alignSelf;
      return next;
    });
    return items === grid.items ? grid : { ...grid, items };
  });
}

// Container alignment.
export function setAlignment<K extends AlignmentProperty>(
  c: Container,
  property: K,
  value: GridState[K],
): Container {
  return onGrid(c, (grid) =>
    grid[property] === value ? grid : { ...grid, [property]: value },
  );
}

// Named template areas.
function sameAreas(a: string[][] | null, b: string[][] | null): boolean {
  if (a === null || b === null) return a === b;
  return a.length === b.length && a.every((row, i) => shallow(row, b[i]));
}

export function setGridTemplateAreas(
  c: Container,
  areas: string[][] | null,
): Container {
  return onGrid(c, (grid) =>
    sameAreas(grid.gridTemplateAreas, areas)
      ? grid
      : { ...grid, gridTemplateAreas: areas },
  );
}

/**
 * Only an existing cell, and only a valid area name, so a bad edit can never
 * make the saved layout fail to load.
 */
export function updateAreaName(
  c: Container,
  row: number,
  col: number,
  name: string,
): Container {
  return onGrid(c, (grid) => {
    const areas = grid.gridTemplateAreas;
    const cells = areas && Object.hasOwn(areas, row) && areas[row];
    if (!cells || !Object.hasOwn(cells, col)) return grid;
    if (!AREA_NAME.test(name) || cells[col] === name) return grid;
    return {
      ...grid,
      gridTemplateAreas: areas.with(row, cells.with(col, name)),
    };
  });
}

// Flex only.

// Container properties and item edits.
export function setFlexProperty<K extends FlexContainerProperty>(
  c: Container,
  property: K,
  value: FlexState[K],
): Container {
  return onFlex(c, (flex) => {
    // TypeScript cannot relate `FlexContainer[K]` to `FlexState[K]`.
    const current: unknown = flex[property];
    return current === value ? flex : { ...flex, [property]: value };
  });
}

/** `item` with `update` sanitised and applied, or `item` itself if unchanged. */
function applyUpdate(
  item: FlexItemNode,
  update: Partial<Omit<FlexItem, "id">>,
): FlexItemNode {
  const basis = update.basis ?? item.basis;
  const next: FlexItemNode = {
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

export function updateFlexItem(
  c: Container,
  id: string,
  update: Partial<Omit<FlexItem, "id">>,
): Container {
  return onFlex(c, (flex) => {
    const items = updateById(flex.items, id, (item) =>
      applyUpdate(item, update),
    );
    return items === flex.items ? flex : { ...flex, items };
  });
}

// Reordering.
/** Moves the item at `from` to index `to`; bad indexes change nothing. */
export function moveItem(c: Container, from: number, to: number): Container {
  return onFlex(c, (flex) => {
    const inRange = (i: number) =>
      Number.isInteger(i) && i >= 0 && i < flex.items.length;
    if (!inRange(from) || !inRange(to) || from === to) return flex;
    const items = [...flex.items];
    const [moved] = items.splice(from, 1);
    items.splice(to, 0, moved);
    return { ...flex, items };
  });
}
