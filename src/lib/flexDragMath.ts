/** An item's on-screen bounding box, tagged with its source-order index. */
export interface ItemRect {
  index: number;
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Returns the `index` of the rect containing (x, y), or null if the point lies
 * in no rect. Right/bottom edges are exclusive so a point exactly on a shared
 * boundary belongs to the next rect.
 *
 * Rects are compared by their on-screen positions, so reverse and wrapped flex
 * layouts need no special handling.
 */
export function findDropIndex(
  rects: ItemRect[],
  x: number,
  y: number,
): number | null {
  const hit = rects.find(
    (r) => x >= r.left && x < r.right && y >= r.top && y < r.bottom,
  );
  return hit ? hit.index : null;
}
