/**
 * Focus was lost: its element unmounted (focus falls back to <body>) or was
 * disabled (a browser drops focus from it), e.g. Undo after the last undo.
 */
export function focusWasLost(): boolean {
  const active = document.activeElement;
  if (active === null || active === document.body) return true;
  return active instanceof HTMLElement && active.matches(":disabled");
}
