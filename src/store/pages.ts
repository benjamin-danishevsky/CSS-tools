/** The two editor pages, each with its own saved layout and undo history. */
import type { EditorMode } from "./modeStore";
import { createPageStore } from "./pageStore";
import type { PageStoreApi } from "./pageStore";

export const useGridPage = createPageStore({
  kind: "grid",
  storageKey: "css-tools-grid-page",
  legacyKey: "css-tools-grid-layout",
  idPrefix: { item: "item-", track: "track-" },
});

export const useFlexPage = createPageStore({
  kind: "flex",
  storageKey: "css-tools-flex-page",
  legacyKey: "css-tools-flex-layout",
  idPrefix: { item: "flex-item-", track: "flex-track-" },
});

export function pageStoreFor(mode: EditorMode): PageStoreApi {
  return mode === "grid" ? useGridPage : useFlexPage;
}
