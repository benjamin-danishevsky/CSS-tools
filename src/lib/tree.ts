/** Pure helpers to find, update and nest containers in the layout tree. */
import type { Container, ItemNode, Level } from "../types/layout";
import { updateById } from "./layoutValues";

export function findRootItem(
  root: Container,
  id: string,
): ItemNode | undefined {
  const items: ItemNode[] = root.items;
  return items.find((item) => item.id === id);
}

/** The depth rule: only a root item may hold a container. */
export function canHaveInner(root: Container, itemId: string): boolean {
  return findRootItem(root, itemId) !== undefined;
}

export function activeContainer(
  root: Container,
  level: Level,
): Container | null {
  if (level === null) return root;
  return findRootItem(root, level)?.inner ?? null;
}

function withInner<T extends ItemNode>(
  items: T[],
  itemId: string,
  inner: Container | undefined,
): T[] {
  return updateById(items, itemId, (item) => {
    const next = { ...item, inner };
    // "No inner container" is an absent key.
    if (inner === undefined) delete next.inner;
    return next;
  });
}

/** Set or clear a root item's inner container; other ids change nothing. */
export function setInner(
  root: Container,
  itemId: string,
  inner: Container | undefined,
): Container {
  // Two branches so each keeps its own item type.
  if (root.kind === "grid") {
    const items = withInner(root.items, itemId, inner);
    return items === root.items ? root : { ...root, items };
  }
  const items = withInner(root.items, itemId, inner);
  return items === root.items ? root : { ...root, items };
}

/** Apply `fn` to the container at `level`; `root` itself when nothing changes. */
export function updateContainerAt(
  root: Container,
  level: Level,
  fn: (c: Container) => Container,
): Container {
  if (level === null) return fn(root);
  const inner = activeContainer(root, level);
  if (!inner) return root;
  const next = fn(inner);
  return next === inner ? root : setInner(root, level, next);
}

/** Every item id and track id, root and inner. */
export function collectIds(root: Container): string[] {
  const tracks = root.kind === "grid" ? [...root.columns, ...root.rows] : [];
  const items: ItemNode[] = root.items;
  return [
    ...tracks.map((track) => track.id),
    ...items.flatMap((item) => [
      item.id,
      ...(item.inner ? collectIds(item.inner) : []),
    ]),
  ];
}

export function innerContainers(
  root: Container,
): { index: number; item: ItemNode; inner: Container }[] {
  const items: ItemNode[] = root.items;
  return items.flatMap((item, index) =>
    item.inner ? [{ index, item, inner: item.inner }] : [],
  );
}
