/** Value and list helpers for layout data. */
import { shallow } from "zustand/shallow";

// A CSS area name, or "." for an empty cell.
export const AREA_NAME = /^[A-Za-z_-][\w-]*$|^\.$/;

/**
 * Make a line span valid: lines are at least 1 (the inputs declare min=1;
 * line 0 is invalid CSS), a reversed span is swapped, and an empty span is
 * widened to one track. Shared by the actions and the reload repair so a
 * session and a reload agree.
 */
export function toLineSpan(start: number, end: number): [number, number] {
  const [low, high] = [start, end]
    .map((line) => Math.max(line, 1))
    .sort((a, b) => a - b);
  return [low, low === high ? low + 1 : high];
}

/** An integer line from user input, or `fallback` when it is not finite. */
export function toLine(value: number, fallback: number): number {
  return Number.isFinite(value) ? Math.round(value) : fallback;
}

/** `order` is an integer and may be negative. `|| 0` also normalises `-0`. */
export function toOrder(value: number): number {
  return Number.isFinite(value) ? Math.trunc(value) || 0 : 0;
}

/** `next` when it differs from `current` (shallowly), otherwise `current`. */
export function keepIfSame<T extends object>(current: T, next: T): T {
  return shallow(current, next) ? current : next;
}

/**
 * Apply `update` to the entry with `id`. Returns the original array when
 * nothing changed, so zundo's shallow `equality` records no undo step for a
 * no-op (dropping an item on its own cell, a resize that rounds to the same
 * value).
 */
export function updateById<T extends { id: string }>(
  list: T[],
  id: string,
  update: (entry: T) => T,
): T[] {
  const index = list.findIndex((entry) => entry.id === id);
  if (index === -1) return list;
  const current = list[index];
  const next = keepIfSame(current, update(current));
  if (next === current) return list;
  return list.with(index, next);
}
