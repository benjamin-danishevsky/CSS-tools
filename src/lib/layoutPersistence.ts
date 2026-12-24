/**
 * Turns saved data of unknown shape (the page store's `{ root }`, or a legacy
 * grid or flex layout) into a validated `Container` tree. Pure: storage is
 * never read or written here.
 */
import {
  ALIGNMENT_VALUES,
  CONTENT_ALIGNMENT_VALUES,
  TRACK_UNITS,
} from "../types/grid";
import type { GridItem, TrackDefinition } from "../types/grid";
import {
  FLEX_ALIGN_CONTENT_VALUES,
  FLEX_ALIGN_ITEMS_VALUES,
  FLEX_BASIS_UNITS,
  FLEX_DIRECTIONS,
  FLEX_JUSTIFY_CONTENT_VALUES,
  FLEX_WRAPS,
} from "../types/flex";
import type { FlexItem } from "../types/flex";
import { MAX_NESTING_DEPTH } from "../types/layout";
import type {
  Container,
  ContainerKind,
  FlexSettings,
  GridSettings,
  ItemNode,
} from "../types/layout";
import { AREA_NAME, toLineSpan, toOrder } from "./layoutValues";
import { collectIds } from "./tree";
import { hasUniqueIds, isOneOf, isRecord, isSize, toSize } from "./validate";

const CONTAINER_KINDS = ["grid", "flex"] as const;

type GridLayout = GridSettings & { items: GridItem[] };
type FlexLayout = FlexSettings & { items: FlexItem[] };

// Repair: fix what the store actions would never have produced (negative or
// non-finite sizes, which JSON saves as null, and bad line spans) rather than
// discard the layout. A wrong type is left for the validators to reject.
function repairNumber(value: unknown, repair: (n: number) => number): unknown {
  if (value === null) return 0;
  return typeof value === "number" ? repair(value) : value;
}

function repairGap(gap: unknown): unknown {
  return isRecord(gap)
    ? {
        row: repairNumber(gap.row, toSize),
        column: repairNumber(gap.column, toSize),
      }
    : gap;
}

function repairTracks(value: unknown): unknown {
  if (!Array.isArray(value)) return value;
  return value.map((t: unknown) =>
    isRecord(t) ? { ...t, value: repairNumber(t.value, toSize) } : t,
  );
}

function repairLines(start: unknown, end: unknown): [unknown, unknown] {
  if (!Number.isInteger(start) || !Number.isInteger(end)) return [start, end];
  return toLineSpan(start as number, end as number);
}

function repairGridItem(item: unknown): unknown {
  if (!isRecord(item)) return item;
  const [gridColumnStart, gridColumnEnd] = repairLines(
    item.gridColumnStart,
    item.gridColumnEnd,
  );
  const [gridRowStart, gridRowEnd] = repairLines(
    item.gridRowStart,
    item.gridRowEnd,
  );
  return {
    ...item,
    gridColumnStart,
    gridColumnEnd,
    gridRowStart,
    gridRowEnd,
  };
}

function repairFlexItem(item: unknown): unknown {
  if (!isRecord(item)) return item;
  const { basis } = item;
  return {
    ...item,
    grow: repairNumber(item.grow, toSize),
    shrink: repairNumber(item.shrink, toSize),
    basis: isRecord(basis)
      ? { ...basis, value: repairNumber(basis.value, toSize) }
      : basis,
    order: repairNumber(item.order, toOrder),
  };
}

// Repair a whole container: its tracks, gap and every item.
function repairContainer(
  value: Record<string, unknown>,
  kind: ContainerKind,
): Record<string, unknown> {
  const { gap, items } = value;
  const repairItem = kind === "grid" ? repairGridItem : repairFlexItem;
  return {
    ...value,
    ...(kind === "grid" && {
      columns: repairTracks(value.columns),
      rows: repairTracks(value.rows),
    }),
    gap: repairGap(gap),
    items: Array.isArray(items) ? items.map(repairItem) : items,
  };
}

// Validate saved data: type guards that decide whether it is safe to restore.
function isTrackList(value: unknown): value is TrackDefinition[] {
  return (
    Array.isArray(value) &&
    value.every(
      (t: unknown) =>
        isRecord(t) &&
        typeof t.id === "string" &&
        isSize(t.value) &&
        isOneOf(t.unit, TRACK_UNITS),
    )
  );
}

function isLinePair(start: unknown, end: unknown): boolean {
  return (
    Number.isInteger(start) &&
    Number.isInteger(end) &&
    (start as number) < (end as number)
  );
}

/** An optional field: absent, or one of the allowed values. */
function isOptionalOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
): boolean {
  return value === undefined || isOneOf(value, allowed);
}

/** A `{ row, column }` gap of two non-negative sizes. */
function isGap(value: unknown): boolean {
  return isRecord(value) && isSize(value.row) && isSize(value.column);
}

// Grid layout checks.
function isGridItem(value: unknown): value is GridItem {
  return (
    isRecord(value) &&
    typeof value.id === "string" &&
    typeof value.label === "string" &&
    typeof value.color === "string" &&
    isLinePair(value.gridColumnStart, value.gridColumnEnd) &&
    isLinePair(value.gridRowStart, value.gridRowEnd) &&
    isOptionalOneOf(value.justifySelf, ALIGNMENT_VALUES) &&
    isOptionalOneOf(value.alignSelf, ALIGNMENT_VALUES)
  );
}

function isTemplateAreas(value: unknown): value is string[][] | null {
  if (value === null) return true;
  if (!Array.isArray(value) || value.length === 0) return false;
  const rows: unknown[] = value;
  const [first] = rows;
  if (!Array.isArray(first) || first.length === 0) return false;
  return rows.every(
    (row) =>
      Array.isArray(row) &&
      row.length === first.length &&
      row.every(
        (name: unknown) => typeof name === "string" && AREA_NAME.test(name),
      ),
  );
}

/** Whether saved data is a grid layout that is safe to restore. */
export function isGridLayout(value: unknown): value is GridLayout {
  return (
    isRecord(value) &&
    isTrackList(value.columns) &&
    isTrackList(value.rows) &&
    hasUniqueIds([...value.columns, ...value.rows]) &&
    isGap(value.gap) &&
    isOneOf(value.justifyItems, ALIGNMENT_VALUES) &&
    isOneOf(value.alignItems, ALIGNMENT_VALUES) &&
    isOneOf(value.justifyContent, CONTENT_ALIGNMENT_VALUES) &&
    isOneOf(value.alignContent, CONTENT_ALIGNMENT_VALUES) &&
    Array.isArray(value.items) &&
    value.items.every(isGridItem) &&
    hasUniqueIds(value.items) &&
    isTemplateAreas(value.gridTemplateAreas)
  );
}

// Flex layout checks.
function isFlexItem(value: unknown): value is FlexItem {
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
    isOptionalOneOf(value.alignSelf, FLEX_ALIGN_ITEMS_VALUES)
  );
}

/** Whether saved data is a flex layout that is safe to restore. */
export function isFlexLayout(value: unknown): value is FlexLayout {
  return (
    isRecord(value) &&
    isOneOf(value.direction, FLEX_DIRECTIONS) &&
    isOneOf(value.wrap, FLEX_WRAPS) &&
    isOneOf(value.justifyContent, FLEX_JUSTIFY_CONTENT_VALUES) &&
    isOneOf(value.alignItems, FLEX_ALIGN_ITEMS_VALUES) &&
    isOneOf(value.alignContent, FLEX_ALIGN_CONTENT_VALUES) &&
    isGap(value.gap) &&
    Array.isArray(value.items) &&
    value.items.every(isFlexItem) &&
    hasUniqueIds(value.items)
  );
}

// Build the tree: keep only known fields, then check each nested layout.
/**
 * The container with its fields picked by name, so unknown saved keys never
 * reach the store. Items still carry any saved `inner`, unchecked.
 */
function toContainer(
  value: Record<string, unknown>,
  kind: ContainerKind,
): Container | null {
  if (kind === "grid") {
    if (!isGridLayout(value)) return null;
    return {
      kind,
      columns: value.columns,
      rows: value.rows,
      gap: value.gap,
      justifyItems: value.justifyItems,
      alignItems: value.alignItems,
      justifyContent: value.justifyContent,
      alignContent: value.alignContent,
      items: value.items,
      gridTemplateAreas: value.gridTemplateAreas,
    };
  }
  if (!isFlexLayout(value)) return null;
  return {
    kind,
    direction: value.direction,
    wrap: value.wrap,
    justifyContent: value.justifyContent,
    alignItems: value.alignItems,
    alignContent: value.alignContent,
    gap: value.gap,
    items: value.items,
  };
}

/**
 * Check each item's saved `inner`. A bad one is removed and its item kept: too
 * deep, unreadable, or reusing an id found elsewhere in the page.
 */
function parseInners<T extends ItemNode>(
  items: T[],
  usedIds: Set<string>,
  depth: number,
): T[] {
  return items.map((item) => {
    if (!("inner" in item)) return item;
    const { inner: saved, ...rest } = item;
    const plain = rest as T;
    if (depth >= MAX_NESTING_DEPTH) return plain;
    const raw: unknown = saved;
    if (!isRecord(raw) || !isOneOf(raw.kind, CONTAINER_KINDS)) return plain;
    const inner = parseContainer(raw, raw.kind, depth + 1);
    if (!inner) return plain;
    const ids = collectIds(inner);
    if (ids.some((id) => usedIds.has(id))) return plain;
    ids.forEach((id) => usedIds.add(id));
    return { ...plain, inner };
  });
}

/**
 * A container of the given `kind` from saved data, or null. The container and
 * its own items are all-or-nothing; only a bad `inner` is dropped on its own.
 */
export function parseContainer(
  value: unknown,
  kind: ContainerKind,
  depth = 0,
): Container | null {
  if (!isRecord(value) || value.kind !== kind) return null;
  const container = toContainer(repairContainer(value, kind), kind);
  if (!container) return null;
  // This container's own ids, so no inner may reuse them.
  const items: ItemNode[] = container.items;
  const usedIds = new Set(
    collectIds({
      ...container,
      items: items.map((item) => ({ ...item, inner: undefined })),
    } as Container),
  );
  // Two branches so each keeps its own item type.
  return container.kind === "grid"
    ? { ...container, items: parseInners(container.items, usedIds, depth) }
    : { ...container, items: parseInners(container.items, usedIds, depth) };
}

// Read layouts saved under the old keys.
/** A layout saved by the old grid or flex store (zustand's envelope), or null. */
export function parseLegacyLayout(
  raw: string | null,
  kind: ContainerKind,
): Container | null {
  if (raw === null) return null;
  let saved: unknown;
  try {
    saved = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!isRecord(saved) || !isRecord(saved.state)) return null;
  return parseContainer({ ...saved.state, kind }, kind);
}

// Entry point used by the page store when it loads.
/** One page: the saved tree, else the legacy layout, else the default. */
export function loadPage(
  kind: ContainerKind,
  persisted: unknown,
  legacyRaw: string | null,
  makeDefault: () => Container,
): Container {
  const root = isRecord(persisted) ? persisted.root : undefined;
  return (
    parseContainer(root, kind) ??
    parseLegacyLayout(legacyRaw, kind) ??
    makeDefault()
  );
}
