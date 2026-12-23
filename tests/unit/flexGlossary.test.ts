import { describe, it, expect } from "vitest";
import { GLOSSARY, type TermKey } from "../../src/lib/glossary";

const FLEX_KEYS: TermKey[] = [
  "flex-direction",
  "flex-wrap",
  "flex-grow",
  "flex-shrink",
  "flex-basis",
  "order",
  "flex-justify-content",
  "flex-align-items",
  "flex-align-content",
  "flex-gap",
  "flex-align-self",
];

describe("flexbox glossary", () => {
  it.each(FLEX_KEYS)("defines a non-empty term and short for %s", (key) => {
    expect(GLOSSARY[key]?.term.trim()).toBeTruthy();
    expect(GLOSSARY[key]?.short.trim()).toBeTruthy();
  });
});
