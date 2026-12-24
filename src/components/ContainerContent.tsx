import { containerOutlineStyle } from "../lib/canvasStyles";
import { itemDisplayLabel } from "../lib/pageOutput";
import { textColorOn } from "../lib/textColor";
import type { Container, ItemNode } from "../types/layout";
import NestedPreview from "./NestedPreview";

/**
 * What a canvas item with an inner container holds: the inner items, plus the
 * colour edge and label badge, which are positioned so they take no layout
 * space. The parent element is the inner container itself.
 */
export default function ContainerContent({
  item,
  inner,
}: {
  item: ItemNode;
  inner: Container;
}) {
  return (
    <>
      <NestedPreview items={inner.items} kind={inner.kind} />
      <span
        aria-hidden="true"
        data-testid={`container-outline-${item.id}`}
        style={containerOutlineStyle(item.color)}
      />
      <span
        data-testid={`container-badge-${item.id}`}
        className="truncate"
        style={{
          position: "absolute",
          // Straddles the top edge, to leave the inner items visible.
          top: 0,
          left: 6,
          transform: "translateY(-50%)",
          maxWidth: "calc(100% - 12px)",
          zIndex: 2,
          pointerEvents: "none",
          padding: "0 4px",
          borderRadius: "var(--radius-sm)",
          // Separates the badge from inner items of the same colour.
          boxShadow: "0 0 0 2px var(--color-bg)",
          backgroundColor: item.color,
          color: textColorOn(item.color),
          fontSize: 10,
          fontWeight: 600,
          lineHeight: "14px",
        }}
      >
        {itemDisplayLabel(item.label)}
      </span>
    </>
  );
}
