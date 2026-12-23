import { TRACK_UNITS } from "../types/grid";
import type { TrackDefinition, TrackUnit } from "../types/grid";
import { sizeToCSS } from "./formatSize";

let nextId = 1;

function generateId(): string {
  return `track-${nextId++}`;
}

/** Units written after a number; "auto" stands alone, so it is not one. */
const NUMBER_UNITS = TRACK_UNITS.filter((unit) => unit !== "auto");

const escapeRegExp = (text: string): string =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// A number followed by one of NUMBER_UNITS, e.g. "1.5fr" or "200px".
const UNIT_PATTERN = new RegExp(
  `^(\\d+(?:\\.\\d+)?)(${NUMBER_UNITS.map(escapeRegExp).join("|")})$`,
);

export function parseTrackString(input: string): TrackDefinition[] {
  const trimmed = input.trim();
  if (!trimmed) return [];

  return trimmed.split(/\s+/).map((token) => {
    if (token === "auto") {
      return { id: generateId(), value: 0, unit: "auto" as TrackUnit };
    }

    const match = token.match(UNIT_PATTERN);
    if (match) {
      return {
        id: generateId(),
        value: parseFloat(match[1]),
        unit: match[2] as TrackUnit,
      };
    }

    return { id: generateId(), value: 1, unit: "fr" as TrackUnit };
  });
}

/** Formats a track as CSS (e.g. `"1fr"`, `"auto"`). Kept for Canvas.tsx. */
export const trackToString: (track: TrackDefinition) => string = sizeToCSS;
