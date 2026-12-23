import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { contrastRatio } from "../../src/lib/textColor";

// Every text colour must reach 4.5:1 (WCAG AA) on each background it is
// drawn on, in both themes. Values are read straight from src/index.css.
const css = readFileSync(resolve(__dirname, "../../src/index.css"), "utf8");

function tokens(selector: string): Record<string, string> {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) throw new Error(`no ${selector} block in index.css`);
  const block = css.slice(start, css.indexOf("}", start));
  const out: Record<string, string> = {};
  for (const m of block.matchAll(/--color-([\w-]+):\s*(#[\da-f]{3,6})/gi)) {
    out[m[1]] = m[2];
  }
  return out;
}

const light = tokens(":root");
const dark = { ...light, ...tokens(".dark") };

const PAIRS: [text: string, background: string][] = [
  ["text", "bg"],
  ["text-secondary", "bg-secondary"],
  ["text-secondary", "bg-tertiary"],
  ["text-muted", "bg"],
  ["text-muted", "bg-secondary"],
  ["text-muted", "bg-tertiary"],
  ["danger", "bg"],
  ["danger", "bg-secondary"],
  ["danger", "bg-tertiary"],
  // Remove buttons on a selected row, and on hover.
  ["danger", "accent-bg"],
  ["danger", "border"],
  ["accent", "bg"],
  ["accent", "bg-secondary"],
  ["accent", "bg-tertiary"],
  ["accent", "accent-bg"],
  ["on-accent", "accent"],
  ["on-accent", "success"],
  ["syntax-selector", "bg-secondary"],
  ["syntax-property", "bg-secondary"],
  ["syntax-value", "bg-secondary"],
  ["syntax-punctuation", "bg-secondary"],
];

describe.each([
  ["light", light],
  ["dark", dark],
])("%s theme", (_name, theme) => {
  it.each(PAIRS)("%s on %s is at least 4.5:1", (text, background) => {
    expect(theme[text], `--color-${text} is missing`).toBeDefined();
    expect(theme[background], `--color-${background} is missing`).toBeDefined();
    expect(
      contrastRatio(theme[text], theme[background]),
    ).toBeGreaterThanOrEqual(4.5);
  });
});
