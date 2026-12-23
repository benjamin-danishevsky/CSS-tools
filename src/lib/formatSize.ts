import type { FlexBasisUnit } from "../types/flex";
import type { TrackUnit } from "../types/grid";

/**
 * Any size the editors store as a number plus a unit: a grid track
 * (`TrackDefinition`) or a flex item basis (`FlexBasis`). Extra fields such
 * as a track's `id` are allowed and ignored.
 */
export interface SizeValue {
  value: number;
  unit: TrackUnit | FlexBasisUnit;
}

/**
 * Formats a size as a CSS value: `"auto"` when the unit is `auto` (the
 * value is ignored), otherwise the number followed by its unit, e.g. `"2fr"`,
 * `"200px"`, `"50%"`.
 */
export function sizeToCSS({ value, unit }: SizeValue): string {
  if (unit === "auto") return "auto";
  return `${value}${unit}`;
}
