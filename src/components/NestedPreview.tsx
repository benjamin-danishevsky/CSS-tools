import type { CSSProperties } from "react";
import {
  flexItemPlacement,
  gridItemPlacement,
  plainItemChrome,
} from "../lib/canvasStyles";
import type {
  ContainerKind,
  FlexItemNode,
  GridItemNode,
  ItemNode,
} from "../types/layout";

/** Centres the label, and lets pointer events through to the parent item. */
const INERT: CSSProperties = {
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  justifyContent: "center",
  textAlign: "center",
  pointerEvents: "none",
};

/**
 * Read-only view of a container's items. Renders the items only: the parent
 * element is the inner container. `kind` says which kind the items belong to.
 */
export default function NestedPreview({
  items,
  kind,
}: {
  items: ItemNode[];
  kind: ContainerKind;
}) {
  return items.map((item) => (
    <div
      key={item.id}
      aria-hidden="true"
      style={{
        ...(kind === "grid"
          ? gridItemPlacement(item as GridItemNode)
          : flexItemPlacement(item as FlexItemNode)),
        ...plainItemChrome(item.color, false, kind),
        ...INERT,
      }}
    >
      {item.label}
    </div>
  ));
}
