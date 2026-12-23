import { TRACK_UNITS } from "../types/grid";
import type { TrackDefinition, TrackUnit } from "../types/grid";
import { sizeToCSS } from "./formatSize";

/** Units written after a number; "auto" stands alone, so it is not one. */
const NUMBER_UNITS = TRACK_UNITS.filter((unit) => unit !== "auto");

const escapeRegExp = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A number followed by one of NUMBER_UNITS, e.g. "1.5fr" or "200px".
const UNIT_PATTERN = new RegExp(
  `^(\\d+(?:\\.\\d+)?)(${NUMBER_UNITS.map(escapeRegExp).join("|")})$`,
);

/**
 * Parses a space-separated track list (e.g. `"200px 1fr auto"`). Tokens that
 * are not a number with a known unit, or `auto`, become `1fr`. Each track's id
 * comes from `makeId`, so ids follow the caller's scheme (the grid store's
 * `track-N` counter) instead of a second counter that could collide with it.
 */
export function parseTrackString(
  input: string,
  makeId: () => string,
): TrackDefinition[] {
  const trimmed = input.trim();
  if (!trimmed) return [];

  return trimmed.split(/\s+/).map((token) => {
    if (token === "auto") {
      return { id: makeId(), value: 0, unit: "auto" as TrackUnit };
    }

    const match = token.match(UNIT_PATTERN);
    if (match) {
      return {
        id: makeId(),
        value: parseFloat(match[1]),
        unit: match[2] as TrackUnit,
      };
    }

    return { id: makeId(), value: 1, unit: "fr" as TrackUnit };
  });
}

/** Formats a track as CSS (e.g. `"1fr"`, `"auto"`). Kept for Canvas.tsx. */
export const trackToString: (track: TrackDefinition) => string = sizeToCSS;
