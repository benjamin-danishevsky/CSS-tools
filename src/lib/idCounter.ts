/**
 * Highest N among ids shaped `${prefix}N`; 0 when none match. Used to re-seed
 * id counters after a layout is restored from storage.
 */
export function maxIdNumber(ids: readonly string[], prefix: string): number {
  let max = 0;
  for (const id of ids) {
    if (!id.startsWith(prefix)) continue;
    const rest = id.slice(prefix.length);
    if (!/^\d+$/.test(rest)) continue;
    max = Math.max(max, Number(rest));
  }
  return max;
}
