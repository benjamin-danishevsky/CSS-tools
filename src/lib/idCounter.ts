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

export interface IdSource {
  item(): string;
  track(): string;
}

/** Sequential ids shaped `${prefix}N`, with separate item and track counters. */
export function createIdSource(prefix: {
  item: string;
  track: string;
}): IdSource & { seed(ids: readonly string[]): void } {
  let items = 0;
  let tracks = 0;
  return {
    item: () => `${prefix.item}${++items}`,
    track: () => `${prefix.track}${++tracks}`,
    // Never backwards: an id already handed out must not be issued again.
    seed(ids) {
      items = Math.max(items, maxIdNumber(ids, prefix.item));
      tracks = Math.max(tracks, maxIdNumber(ids, prefix.track));
    },
  };
}
