/** WCAG 2 contrast helpers for `#rgb` / `#rrggbb` colours. */

function parseHex(color: string): [number, number, number] | null {
  const short = /^#([\da-f])([\da-f])([\da-f])$/i.exec(color);
  const long = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(color);
  const parts = long
    ? long.slice(1)
    : short
      ? short.slice(1).map((c) => c + c)
      : null;
  if (!parts) return null;
  const [r, g, b] = parts.map((p) => parseInt(p, 16) / 255);
  return [r, g, b];
}

function linear(s: number): number {
  return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
}

function luminance(color: string): number {
  const rgb = parseHex(color);
  if (!rgb) throw new Error(`Unreadable colour: ${color}`);
  const [r, g, b] = rgb.map(linear);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/** Contrast ratio between two colours, from 1 to 21. Throws on unreadable input. */
export function contrastRatio(a: string, b: string): number {
  const la = luminance(a);
  const lb = luminance(b);
  return (Math.max(la, lb) + 0.05) / (Math.min(la, lb) + 0.05);
}

/**
 * Black or white, whichever contrasts more with the background; the better
 * of the two is always at least 4.5:1. Unreadable colours get white.
 */
export function textColorOn(background: string): "#000" | "#fff" {
  if (!parseHex(background)) return "#fff";
  // Above this luminance black contrasts more than white does.
  return luminance(background) > 0.179 ? "#000" : "#fff";
}
