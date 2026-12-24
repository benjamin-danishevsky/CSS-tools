import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { itemDisplayLabel } from "../lib/pageOutput";
import { focusWasLost } from "../lib/focus";
import { isPointerDragActive } from "../lib/usePointerDrag";
import {
  useActiveContainer,
  useEditingItem,
  useEditor,
  useRoot,
} from "../store/editor";
import { useModeStore } from "../store/modeStore";
import type { Container, ContainerKind } from "../types/layout";
import ActualSizeView from "./ActualSizeView";
import Canvas from "./Canvas";
import ErrorBoundary from "./ErrorBoundary";
import FlexCanvas from "./FlexCanvas";
import FlexSidebar from "./FlexSidebar";
import Sidebar from "./Sidebar";
import { KIND_NAMES } from "./ui/InnerLayoutControls";

/**
 * Escape typed into these edits text; it must not leave the item. Selects,
 * checkboxes and buttons are not text entry: Escape there exits.
 */
const TEXT_ENTRY = [
  "input:not([type])",
  ...["text", "number", "search", "email", "url", "tel", "password"].map(
    (type) => `input[type="${type}"]`,
  ),
  "textarea",
  '[contenteditable]:not([contenteditable="false"])',
].join(", ");

function isTextEntry(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(TEXT_ENTRY) !== null;
}

/**
 * The canvas element for an item id, searched within `scope`. A loop rather
 * than a `[data-item-id="..."]` selector, so ids need no CSS escaping.
 */
function findItemElement(
  scope: ParentNode | null | undefined,
  id: string | null,
): HTMLElement | undefined {
  return Array.from(
    scope?.querySelectorAll<HTMLElement>("[data-item-id]") ?? [],
  ).find((el) => el.dataset.itemId === id);
}

// Shared style for the buttons in the breadcrumb bar.
const BAR_BUTTON =
  "rounded-md px-2.5 py-1 text-xs font-medium transition hover:brightness-95";

/** The sidebar and canvas for each container kind. */
const EDITORS = {
  grid: { Sidebar, Canvas },
  flex: { Sidebar: FlexSidebar, Canvas: FlexCanvas },
} as const;

/** Both sidebars are this wide; the hidden page render leaves room for one. */
const SIDEBAR_WIDTH = 280;

interface Size {
  width: number;
  height: number;
}

// The two layouts offered when an entered item has nothing inside yet.
const EMPTY_CHOICES: { kind: ContainerKind; hint: string }[] = [
  { kind: "grid", hint: "Rows and columns" },
  { kind: "flex", hint: "A row or column of items" },
];

/** The entered item has no inner container yet: pick one. */
function EmptyState({ itemId, label }: { itemId: string; label: string }) {
  const makeContainer = useEditor((s) => s.makeContainer);
  const firstChoiceRef = useRef<HTMLButtonElement>(null);

  // After "Remove inner layout" its button is gone; offer the next step.
  useEffect(() => {
    if (focusWasLost()) firstChoiceRef.current?.focus();
  }, []);

  return (
    <section
      aria-labelledby="empty-state-title"
      className="canvas-surface flex flex-1 items-center justify-center overflow-auto p-6"
    >
      <div
        className="flex max-w-md flex-col items-center gap-4 rounded-xl p-8 text-center"
        style={{
          border: "2px dashed var(--color-canvas-grid)",
          backgroundColor: "var(--color-bg)",
        }}
      >
        <h2
          id="empty-state-title"
          className="text-base font-bold text-fg"
        >
          {`${label} has no layout inside yet`}
        </h2>
        <p className="text-sm" style={{ color: "var(--color-text-secondary)" }}>
          Choose how to arrange what goes inside it.
        </p>
        <div className="flex gap-3">
          {EMPTY_CHOICES.map(({ kind, hint }, index) => (
            <button
              key={kind}
              ref={index === 0 ? firstChoiceRef : undefined}
              type="button"
              aria-describedby={`empty-state-hint-${kind}`}
              onClick={() => makeContainer(itemId, kind)}
              className="flex flex-col items-center gap-1 rounded-lg px-5 py-3 transition hover:brightness-95 bg-accent-bg text-accent border border-accent-light"
            >
              <span className="text-sm font-bold">{`Make it a ${KIND_NAMES[kind]}`}</span>
              <span
                id={`empty-state-hint-${kind}`}
                // Kept out of the button's name; read as its description.
                aria-hidden="true"
                className="text-[11px] font-medium text-fg-secondary"
              >
                {hint}
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}

/** The canvas area while Actual size is on; empty until the first measure. */
function ActualSizeCanvas({
  size,
  label,
  inner,
}: {
  size: Size | null;
  label: string;
  inner: Container | null;
}) {
  if (!size || !inner) return <section className="canvas-surface flex-1" />;
  return (
    <ActualSizeView
      container={inner}
      label={label}
      width={size.width}
      height={size.height}
    />
  );
}

// The bar shown while inside an item: Page › item, Actual size and Exit.
function Breadcrumb({
  label,
  actualSize,
  onToggleActualSize,
}: {
  label: string;
  /** Whether the Actual size view is on; undefined hides its button. */
  actualSize?: boolean;
  onToggleActualSize: () => void;
}) {
  const exitItem = useEditor((s) => s.exitItem);
  const currentRef = useRef<HTMLSpanElement>(null);

  // Entering unmounts the control that was used; give focus a home.
  useEffect(() => {
    if (focusWasLost()) currentRef.current?.focus();
  }, []);

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex shrink-0 items-center gap-2 px-4 py-2 border-b border-border bg-surface-secondary"
    >
      <button
        type="button"
        onClick={() => exitItem()}
        className={`text-accent ${BAR_BUTTON} hover:bg-border`}
      >
        Page
      </button>
      <span
        aria-hidden="true"
        className="text-sm text-fg-muted"
      >
        ›
      </span>
      <span
        ref={currentRef}
        tabIndex={-1}
        aria-current="location"
        className="truncate text-sm font-semibold text-fg"
      >
        {label}
      </span>
      <div className="ml-auto flex items-center gap-2">
        {actualSize !== undefined && (
          <button
            type="button"
            aria-pressed={actualSize}
            onClick={onToggleActualSize}
            className={`${BAR_BUTTON} ${
              actualSize
                ? "bg-accent-bg font-semibold"
                : "bg-surface-tertiary hover:bg-border"
            }`}
            style={{
              color: actualSize ? "var(--color-accent)" : "var(--color-text)",
              // Pressed differs by more than colour: an accent ring and bold.
              boxShadow: actualSize
                ? "inset 0 0 0 1px var(--color-accent)"
                : "none",
            }}
          >
            Actual size
          </button>
        )}
        <button
          type="button"
          onClick={() => exitItem()}
          className={`text-fg ${BAR_BUTTON} bg-surface-tertiary hover:bg-border`}
        >
          Exit
        </button>
      </div>
    </nav>
  );
}

/**
 * The editing area: at page level, the sidebar and canvas for the page's root;
 * drilled into an item, a breadcrumb bar above either the empty state or the
 * sidebar and canvas for the item's inner container. Escape leaves the item.
 */
export default function EditorFrame() {
  // Store state: the item being edited, its inner container and the page root.
  const editingItemId = useEditor((s) => s.editingItemId);
  const item = useEditingItem();
  const exitItem = useEditor((s) => s.exitItem);
  const active = useActiveContainer();
  const kind = active?.kind;
  const root = useRoot();
  const mode = useModeStore((s) => s.mode);

  // Actual size: on/off, the item's last measured page-level size, and what
  // that measurement was taken for (the page, and the window-resize count).
  const [actualSize, setActualSize] = useState(false);
  const [size, setSize] = useState<Size | null>(null);
  const [measuredFor, setMeasuredFor] = useState<{
    root: Container;
    resizes: number;
  } | null>(null);
  const [resizes, setResizes] = useState(0);
  const layerRef = useRef<HTMLDivElement>(null);

  // A new view level (exit, enter, an undo jump, a page switch) turns it off.
  const viewKey = `${mode}:${editingItemId ?? ""}`;
  const [shownViewKey, setShownViewKey] = useState(viewKey);
  if (shownViewKey !== viewKey) {
    setShownViewKey(viewKey);
    setActualSize(false);
    setSize(null);
    setMeasuredFor(null);
  }

  const showActualSize = actualSize && item?.inner !== undefined;
  // Measured fresh each time it turns on, and again after a window resize or
  // a change to the page while it is on.
  const measuring =
    showActualSize &&
    (measuredFor?.root !== root || measuredFor.resizes !== resizes);

  // Each toggle starts again with no measurement.
  function toggleActualSize() {
    setActualSize(!actualSize);
    setSize(null);
    setMeasuredFor(null);
  }

  // Count window resizes while Actual size is on, so the item is measured again.
  useEffect(() => {
    if (!actualSize) return;
    const onResize = () => setResizes((n) => n + 1);
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [actualSize]);

  // Read the entered item's box from the hidden page render, then drop it.
  // Runs before paint, so the hidden layer is never on screen for a frame.
  useLayoutEffect(() => {
    if (!measuring) return;
    const box = findItemElement(layerRef.current, editingItemId)
      ?.getBoundingClientRect();
    setSize({ width: box?.width ?? 0, height: box?.height ?? 0 });
    setMeasuredFor({ root, resizes });
  }, [measuring, editingItemId, root, resizes]);

  // Escape leaves the item, unless something else used it (a drag, a menu,
  // a tip) or it was typed into a field.
  useEffect(() => {
    if (editingItemId === null) return;
    function onKeyDown(e: KeyboardEvent) {
      if (e.key !== "Escape" || e.defaultPrevented) return;
      if (isPointerDragActive() || isTextEntry(e.target)) return;
      e.preventDefault();
      exitItem();
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [editingItemId, exitItem]);

  // Leaving unmounts the breadcrumb; put focus back on the item that was left.
  const previous = useRef(editingItemId);
  useEffect(() => {
    const left = previous.current;
    previous.current = editingItemId;
    if (left === null || editingItemId !== null || !focusWasLost()) return;
    findItemElement(document, left)?.focus();
  }, [editingItemId]);

  // A level change remounts the canvas, so no drag or preview carries over.
  const level = editingItemId ?? "page";
  const Editor = kind ? EDITORS[kind] : null;

  // Render: breadcrumb; the empty state, or the sidebar beside the canvas or
  // Actual size view; and the hidden measuring layer.
  return (
    <div className="relative flex min-w-0 flex-1 flex-col overflow-hidden">
      {item && (
        <Breadcrumb
          key={item.id}
          label={itemDisplayLabel(item.label)}
          actualSize={item.inner ? actualSize : undefined}
          onToggleActualSize={toggleActualSize}
        />
      )}
      <div className="flex min-h-0 flex-1 overflow-hidden">
        {item && !item.inner ? (
          <EmptyState itemId={item.id} label={itemDisplayLabel(item.label)} />
        ) : Editor ? (
          <>
            <Editor.Sidebar />
            {showActualSize && item ? (
              <ActualSizeCanvas size={size} label={item.label} inner={active} />
            ) : (
              <ErrorBoundary key={`${kind}-canvas-${level}`} name="canvas">
                <Editor.Canvas />
              </ErrorBoundary>
            )}
          </>
        ) : null}
      </div>
      {measuring && (
        // Over the whole editor area, breadcrumb included, so the page
        // canvas gets the size it has at page level.
        <div
          ref={layerRef}
          data-testid="actual-size-measure"
          aria-hidden="true"
          className="flex"
          style={{
            position: "absolute",
            inset: 0,
            visibility: "hidden",
            pointerEvents: "none",
          }}
        >
          <div style={{ width: SIDEBAR_WIDTH, flexShrink: 0 }} />
          {/* A crash here must not take the whole editor down. */}
          <ErrorBoundary name="Actual size view">
            {root.kind === "grid" ? (
              <Canvas staticRoot />
            ) : (
              <FlexCanvas staticRoot />
            )}
          </ErrorBoundary>
        </div>
      )}
    </div>
  );
}
