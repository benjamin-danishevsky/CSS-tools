/**
 * Small checks for data of unknown shape, such as a layout parsed from
 * `localStorage`. Shared by the saved-page loader, the container operations
 * and the Select control.
 */

/** True for any non-null object (arrays included). */
export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

/** A finite number that is zero or more: a usable gap, track or flex size. */
export function isSize(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

/**
 * True when `value` is one of the `allowed` strings. Pass a union's `as const`
 * array (e.g. `TRACK_UNITS`) to narrow `value` to that union.
 */
export function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return (
    typeof value === "string" && (allowed as readonly string[]).includes(value)
  );
}

/**
 * True when no two entries share an `id`. Repeated ids would give duplicate
 * React keys and apply one update twice. An entry that is not a record is
 * compared as itself, so the check never throws on unvalidated data.
 */
export function hasUniqueIds(list: readonly unknown[]): boolean {
  const ids = list.map((entry) => (isRecord(entry) ? entry.id : entry));
  return new Set(ids).size === ids.length;
}

/**
 * Non-finite and negative numbers would produce invalid CSS; use 0. `-0` also
 * becomes `+0`, so it compares equal (by `Object.is`) to a stored 0.
 */
export function toSize(value: number): number {
  return Number.isFinite(value) && value > 0 ? value : 0;
}
