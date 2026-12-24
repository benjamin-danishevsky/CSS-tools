/** Hooks that read the page picked by the Grid | Flexbox mode switch. */
import { useStore } from "zustand";
import { activeContainer, findRootItem } from "../lib/tree";
import type {
  Container,
  FlexContainer,
  GridContainer,
  ItemNode,
} from "../types/layout";
import { useModeStore } from "./modeStore";
import type { PageStore, PageStoreApi } from "./pageStore";
import { pageStoreFor } from "./pages";

export function useActivePageStore(): PageStoreApi {
  return pageStoreFor(useModeStore((s) => s.mode));
}

export function useEditor<T>(selector: (s: PageStore) => T): T {
  // `useStore` rather than calling the returned store hook: React Compiler
  // only treats `use…` calls as hooks, and could otherwise memoize that call.
  return useStore(useActivePageStore(), selector);
}

/** The root item being edited (drilled into), or undefined at page level. */
export function useEditingItem(): ItemNode | undefined {
  return useEditor((s) =>
    s.editingItemId === null
      ? undefined
      : findRootItem(s.root, s.editingItemId),
  );
}

/** The container being edited; null when the entered item has no `inner`. */
export function useActiveContainer(): Container | null {
  return useEditor((s) => activeContainer(s.root, s.editingItemId));
}

// `select` runs outside the store subscription, so it may build new objects
// without making zustand re-render in a loop.

/** Throws unless the active container is a grid; mount only when it is. */
export function useGridContainer<T>(select: (c: GridContainer) => T): T {
  const container = useActiveContainer();
  if (container?.kind !== "grid") {
    throw new Error("useGridContainer: the active container is not a grid");
  }
  return select(container);
}

/** Throws unless the active container is flex; mount only when it is. */
export function useFlexContainer<T>(select: (c: FlexContainer) => T): T {
  const container = useActiveContainer();
  if (container?.kind !== "flex") {
    throw new Error("useFlexContainer: the active container is not flex");
  }
  return select(container);
}

export function useRoot(): Container {
  return useEditor((s) => s.root);
}
