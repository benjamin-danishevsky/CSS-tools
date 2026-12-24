import { useFlexPage, useGridPage } from "../../src/store/pages";
import type { PageStoreApi } from "../../src/store/pageStore";
import type {
  Container,
  ContainerKind,
  FlexContainer,
  GridContainer,
  Level,
} from "../../src/types/layout";

/** The page store for one editor. */
export function pageStore(kind: ContainerKind): PageStoreApi {
  return kind === "grid" ? useGridPage : useFlexPage;
}

/**
 * Put `root` on a page, optionally entering an item and selecting one, then
 * empty that page's undo history so the seed itself is not an undo step.
 */
export function seedPage(
  kind: ContainerKind,
  root: Container,
  view: { editingItemId?: Level; selectedItemId?: string | null } = {},
): void {
  const store = pageStore(kind);
  store.setState({
    root,
    editLevel: null,
    editingItemId: view.editingItemId ?? null,
    selectedItemId: view.selectedItemId ?? null,
  });
  store.temporal.getState().clear();
  // The next real change starts its own undo step.
  store.getState().breakUndoGroup();
}

/** The grid page's root container. */
export function gridRoot(): GridContainer {
  const { root } = useGridPage.getState();
  if (root.kind !== "grid") throw new Error("grid page root is not a grid");
  return root;
}

/** The flex page's root container. */
export function flexRoot(): FlexContainer {
  const { root } = useFlexPage.getState();
  if (root.kind !== "flex") throw new Error("flex page root is not flex");
  return root;
}
