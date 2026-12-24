import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";
import { useFlexPage, useGridPage } from "../src/store/pages";
import { useModeStore } from "../src/store/modeStore";

/**
 * Puts every store back to its default state: default grid and flex pages
 * (with fresh ids) at page level, grid mode, empty undo histories with
 * tracking on, and an empty localStorage. Runs before every test. It resets
 * store state only: DOM state such as the `dark` class on <html> is left to
 * the tests that set it.
 *
 * It acts on the store instances imported here, not on copies loaded after
 * `vi.resetModules()`. Wrap a mid-test call in `act` if components are mounted.
 */
export function resetAllStores(): void {
  for (const store of [useGridPage, useFlexPage]) {
    // Back to page level first, so `reset()` replaces the whole page.
    store.setState({ editingItemId: null, editLevel: null });
    store.getState().reset();
    store.temporal.getState().resume();
    store.temporal.getState().clear();
  }
  useModeStore.getState().setMode("grid");
  // Last: the resets above write to storage.
  localStorage.clear();
}

beforeEach(resetAllStores);
