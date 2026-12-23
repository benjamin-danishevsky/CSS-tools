/** Palette cycled through when new items are added (shared by grid and flex). */
export const ITEM_COLORS: readonly string[] = [
  "#6c5ce7",
  "#00b894",
  "#e17055",
  "#0984e3",
  "#fdcb6e",
  "#e84393",
  "#00cec9",
  "#d63031",
  "#a29bfe",
  "#55efc4",
];

/** The palette colour for the item at `index`, wrapping round the palette. */
export function paletteColor(index: number): string {
  return ITEM_COLORS[index % ITEM_COLORS.length];
}
