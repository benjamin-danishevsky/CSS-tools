# CSS-Tools — Visual CSS Grid and Flexbox Editor

## What this is
A single-page React app with two editors, switched from the toolbar (Grid | Flexbox):
- **Grid** — visually build CSS Grid layouts by dragging, resizing, and placing items on a grid canvas.
- **Flexbox** — set container and item flex properties and drag items to reorder them on a flex canvas.

**Nested layouts** (both editors): an item on the page can hold its own grid or flexbox, in any combination, one level deep. Drill in by double-clicking the item, pressing Enter on it, or using "Edit inside"; leave with Escape, Exit or the breadcrumb. The page canvas previews inner layouts, and an "Actual size" view shows one at the item's on-page size.

The output is copyable CSS and HTML for the whole page. The chosen mode and both layouts are saved in `localStorage` and restored on reload. No backend. No auth. Ship as static files.

## Stack
- React 19 + Vite
- TypeScript (strict mode)
- Tailwind CSS 3 for app chrome only (NOT for the grid output — output must be plain CSS)
- zustand for state: one store module (`pageStore`) instantiated per page (grid and flex), plus a tiny `modeStore`; no prop drilling
- zustand `persist` middleware (inside `temporal`) to save layouts
- zundo (zustand temporal middleware) for undo/redo
- Pointer events for drag interactions (no drag library)
- CSS custom properties for dark/light theming
- Vitest + React Testing Library for unit/component tests
- Playwright for E2E tests

## Architecture

```
src/
  components/
    Canvas/          # The visual grid. Renders grid lines, items, drag handles.
      TrackLabels.tsx   # Column/row track size labels around the grid.
      ResizeHandles.tsx # Track resize handles; a whole resize is one undo step.
    Sidebar/         # Property controls: template-rows, template-columns, gap, alignment.
    CodePanel/       # Live CSS output with syntax highlighting and copy button.
      highlight.tsx  # Tokenizes generated CSS into colored spans (theme CSS variables).
    Toolbar/         # Grid/Flex mode switch (ModeSwitch.tsx), presets, reset, undo/redo, dark mode toggle.
    FlexCanvas/      # The flex canvas: a real display:flex container; click to select, drag to reorder.
    FlexSidebar/     # Flex container controls and the item list/editor.
      ItemEditor.tsx # Editor for the selected flex item.
    ui/              # Shared sidebar controls used by both editors.
      Field.tsx      # Label + InfoTip wrapper (InfoTip kept outside the <label>).
      NumberField.tsx # Number input with draft text; empty input commits nothing unless emptyValue is set.
      Select.tsx     # Labelled select over a const option array; optional "—" (unset) option.
      SectionHeader.tsx # Sidebar section title with optional InfoTip and action button.
      ItemRow.tsx    # Item list row: swatch, label, selected/hover state, optional remove slot.
      controlStyle.ts # Shared input colours (theme CSS variables).
      InnerLayoutControls.tsx # "Edit inside", "Remove inner layout" and the "Inside <item>" sidebar header.
    EditorFrame.tsx  # Sidebar + canvas for the active level; breadcrumb, empty state, Escape to exit, Actual size toggle.
    ContainerContent.tsx # What a container item shows on the canvas: preview, colour edge, label badge.
    NestedPreview.tsx # Read-only render of an inner container's items.
    ActualSizeView.tsx # View-only inner container at the item's measured page size.
    ErrorBoundary.tsx # Catches a crash in one panel; App wraps the code panel, EditorFrame wraps each canvas and the hidden Actual size measuring layer.
    ErrorFallback.tsx # "Something went wrong in the <name>." with a Try again button.
    InfoTip.tsx      # Accessible "info" popover with a plain-language definition (hover/focus).
    GlossaryVisual.tsx # Small static diagram for each glossary term, shown inside InfoTip.
  store/
    pageStore.ts     # createPageStore(): one page's layout tree, level-aware actions, undo (temporal) + persist.
    pages.ts         # useGridPage ("css-tools-grid-page") and useFlexPage ("css-tools-flex-page").
    editor.ts        # Hooks for the active page and the container being edited.
    modeStore.ts     # Active editor ("grid" | "flex"), saved to "css-tools-mode". Not undoable.
    storeHelpers.ts  # Shared undo/save setup for the page stores (temporalOptions, saveLayout).
  lib/
    cssGenerator.ts  # Grid declaration builders used by pageOutput; generateCSS (one grid, no nesting) is kept as a test reference.
    htmlGenerator.ts # escapeHtml (used by pageOutput); single-level generateHTML/generateFlexHTML kept as test references.
    gridParser.ts    # parseTrackString(input, makeId): "1fr 200px auto" → tracks (builds the grid presets).
    containerOps.ts  # Pure layout operations on one Container, page root or inner.
    presets.ts       # Default layouts and grid/flex presets.
    tree.ts          # Pure helpers to find, update and nest containers in the layout tree.
    layoutPersistence.ts # Validates and repairs saved layouts; reads the old "css-tools-grid-layout" / "css-tools-flex-layout" keys.
    pageOutput.ts    # The output path: generatePageCSS / generatePageHTML / explainPage — whole page, nesting included (used by CodePanel).
    canvasStyles.ts  # Inline styles shared by the canvases and previews.
    layoutValues.ts  # Line-span/order sanitisers and no-op-preserving list updates.
    focus.ts         # focusWasLost(): detects focus dropped by an unmounted or disabled control.
    formatSize.ts    # sizeToCSS(): one formatter for track sizes and flex-basis.
    validate.ts      # Shared type guards/sanitisers for saved layouts (isOneOf, toSize, ...).
    usePointerDrag.ts # Pointer drag hook: capture, primary button only, cancel on Escape/pointercancel.
    flexCssGenerator.ts  # Flex declaration builders used by pageOutput; generateFlexCSS (one container) is kept as a test reference.
    flexHtmlGenerator.ts # Re-exports generateFlexHTML (single level; test reference only).
    explainFlexLayout.ts # Pure function: one flex container → plain-English sentences (explainPage calls it per container).
    flexDragMath.ts  # Pure hit-testing for flex drag-to-reorder (on-screen rects).
    itemColors.ts    # Item colour palette shared by both editors.
    idCounter.ts     # createIdSource(): item/track ids, re-seeded after a saved layout is restored.
    dragMath.ts      # Pure hit-testing/geometry helpers for pointer drag and track resize.
    explainLayout.ts # Pure function: one grid container → plain-English description (explainPage calls it per container).
    glossary.ts      # Glossary terms and definitions used by InfoTip.
    useTheme.ts      # Dark/light toggle hook; persists preference in localStorage.
  types/
    grid.ts          # GridState, GridItem, TrackDefinition types; each string union comes from a const array (TRACK_UNITS, ALIGNMENT_VALUES, ...).
    flex.ts          # FlexState, FlexItem, FlexPresetKey types; unions from const arrays (FLEX_DIRECTIONS, ...).
    layout.ts        # Container / ItemNode tree types and MAX_NESTING_DEPTH.
  App.tsx
  main.tsx
```

## Core data model

```ts
type TrackUnit = 'fr' | 'px' | '%' | 'auto';
type TrackDefinition = { id: string; value: number; unit: TrackUnit };

interface GridItem {
  id: string;
  label: string;
  color: string;
  gridColumnStart: number;
  gridColumnEnd: number;
  gridRowStart: number;
  gridRowEnd: number;
  justifySelf?: AlignmentValue;
  alignSelf?: AlignmentValue;
}

type AlignmentValue = 'start' | 'end' | 'center' | 'stretch';
type ContentAlignmentValue = AlignmentValue | 'space-between' | 'space-around' | 'space-evenly';

interface GridState {
  columns: TrackDefinition[];
  rows: TrackDefinition[];
  gap: { row: number; column: number };
  justifyItems: AlignmentValue;
  alignItems: AlignmentValue;
  justifyContent: ContentAlignmentValue;
  alignContent: ContentAlignmentValue;
  items: GridItem[];
  selectedItemId: string | null;
  gridTemplateAreas: string[][] | null; // null = not using named areas
}
```

## Flex data model

```ts
type FlexDirection = 'row' | 'row-reverse' | 'column' | 'column-reverse';
type FlexWrap = 'nowrap' | 'wrap' | 'wrap-reverse';
type FlexBasisUnit = 'auto' | 'px' | '%';

interface FlexItem {
  id: string;
  label: string;
  color: string;
  grow: number;          // ≥ 0
  shrink: number;        // ≥ 0
  basis: { value: number; unit: FlexBasisUnit };
  order: number;         // integer
  alignSelf?: 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'baseline';
}

interface FlexState {
  direction: FlexDirection;
  wrap: FlexWrap;
  justifyContent: 'flex-start' | 'flex-end' | 'center' | 'space-between' | 'space-around' | 'space-evenly';
  alignItems: 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'baseline';
  alignContent: 'flex-start' | 'flex-end' | 'center' | 'stretch' | 'space-between' | 'space-around' | 'space-evenly';
  gap: { row: number; column: number };
  items: FlexItem[];
  selectedItemId: string | null;
}
```

## Layout tree

Each page is one `Container`; a root item may hold another in `inner`.

```ts
type ContainerKind = 'grid' | 'flex';
type GridSettings = Omit<GridState, 'items' | 'selectedItemId'>;
type FlexSettings = Omit<FlexState, 'items' | 'selectedItemId'>;

interface GridItemNode extends GridItem { inner?: Container }
interface FlexItemNode extends FlexItem { inner?: Container }

type GridContainer = { kind: 'grid' } & GridSettings & { items: GridItemNode[] };
type FlexContainer = { kind: 'flex' } & FlexSettings & { items: FlexItemNode[] };
type Container = GridContainer | FlexContainer;
type ItemNode = GridItemNode | FlexItemNode;

type Level = string | null; // null = page root, else the root item being edited
const MAX_NESTING_DEPTH = 1;
```

Layout actions, presets and reset apply to the container at the current level. Each page has one undo history covering both levels; undo/redo switches the view to the level that changed. Selection and the current level are not saved.

## Rules

- **CSS output must be valid, copy-pasteable CSS.** No Tailwind classes in output. No framework-specific syntax.
- **Canvas must show real CSS Grid rendering.** The canvas IS a CSS grid container, and the flex canvas IS a real `display: flex` container — don't fake either with absolute positioning.
- **Grid lines must be visible.** Use dashed borders or background tricks to show track boundaries even when cells are empty.
- **One source of truth.** The zustand store drives both the canvas and the code panel. Never let them diverge.
- **No premature optimization.** Ship working features before polishing animations.
- **Accessibility baseline.** All controls keyboard-accessible. Visible focus rings. Buttons have labels.
- **Desktop-only.** Minimum viewport 1024px. No responsive breakpoints needed.
- **Pointer events only.** No drag libraries. Use native pointer events for all drag interactions.
- **Dark mode via CSS custom properties.** Default to `prefers-color-scheme`. Manual toggle in toolbar. Persist preference in `localStorage`.
- **Colorful/playful design.** Figma/Framer-inspired aesthetic — vibrant accent colors, rounded corners, visual personality. Not a gray dev-tool look.

## CSS output format

```css
.container {
  display: grid;
  grid-template-columns: 1fr 2fr 1fr;
  grid-template-rows: auto 1fr auto;
  grid-template-areas:
    "header header header"
    "sidebar main main"
    "footer footer footer";
  gap: 16px;
  justify-items: center;
}

.item-1 {
  grid-column: 1 / 3;
  grid-row: 1 / 2;
}
```

Alignment properties are omitted at their `stretch` default. A `grid-template-*` line is omitted when its track list is empty. Items are placed by line numbers; `grid-area` is not written.

## HTML export format

```html
<div class="container">
  <div class="item-1">Item 1</div>
  <div class="item-2">Item 2</div>
</div>
```

## Flex CSS output format

`display`, `flex-direction`, `flex-wrap` and gap are always written. `justify-content` is omitted when `flex-start`, `align-items` when `stretch`, and `align-content` when `stretch` or when not wrapping. Each item always gets `flex: grow shrink basis`, plus `order` and `align-self` when set.

```css
.container {
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  gap: 16px;
  justify-content: space-between;
}

.item-1 {
  flex: 1 1 200px;
  order: 2;
}
```

Flex HTML export uses the same structure as the grid HTML export.

## Nested output format

A root item with an inner container gets its placement and container properties in one `.item-N` rule, followed by a `.item-N-M` rule per inner item. Here a grid page's header holds a flexbox:

```css
.container {
  display: grid;
  grid-template-columns: 1fr;
  grid-template-rows: auto 1fr;
  gap: 16px;
}

.item-1 {
  grid-column: 1 / 2;
  grid-row: 1 / 2;
  display: flex;
  flex-direction: row;
  flex-wrap: nowrap;
  gap: 8px;
  justify-content: space-between;
  align-items: center;
}

.item-1-1 {
  flex: 0 1 auto;
}

.item-1-2 {
  flex: 0 1 auto;
}

.item-2 {
  grid-column: 1 / 2;
  grid-row: 2 / 3;
}
```

The HTML nests to match, and a container item holds its inner items instead of its label:

```html
<div class="container">
  <div class="item-1">
    <div class="item-1-1">Logo</div>
    <div class="item-1-2">Links</div>
  </div>
  <div class="item-2">Main</div>
</div>
```

## Commands
- `npm run dev` — start dev server
- `npm run build` — production build
- `npm run preview` — serve the production build locally
- `npm run lint` — oxlint
- `npm run typecheck` — tsc -b
- `npm test` — run Vitest unit/component tests
- `npm run test:watch` — run Vitest in watch mode
- `npm run test:e2e` — run Playwright E2E tests

## Testing approach
Full TDD with Vitest + React Testing Library + Playwright.

**Unit tests** (Vitest):
- `cssGenerator.ts` — gridState → correct CSS string
- `htmlGenerator.ts` — gridState → correct HTML string
- `gridParser.ts` — parse track strings into typed arrays
- `pageStore.ts` — all actions produce correct state transitions at both levels, undo/redo works

**Component tests** (Vitest + RTL):
- Sidebar controls update the store
- CodePanel reflects store changes
- Canvas renders correct grid styles

**E2E tests** (Playwright):
- User builds a layout from scratch using only the UI
- Preset buttons load correct configurations
- Copy CSS button works
- Export HTML button works
- Dark mode toggle works and persists
- Undo/redo buttons work
- Flex mode: Card Wrap preset, mode and both layouts survive a reload, drag-to-reorder
- Nested layouts: build a grid page with a flex navbar header, pasted output matches the canvas, both pages survive a reload, old saved layouts appear after the upgrade, keyboard-only drill-in, Actual size caption matches the item's page size

**Validation criteria** (still applies):
1. Does the canvas match the CSS output when pasted into a blank HTML file?
2. Do all controls update both canvas and code panel?
3. Can the user go from zero to a complete layout without touching code?

## Do not
- Add a backend or database
- Use CSS-in-JS (styled-components, emotion). Tailwind for app UI, inline styles for the grid and flex canvases.
- Over-engineer: no router, no i18n, no analytics
- Add responsive breakpoints — this is a desktop-only tool
- Support `minmax()` track definitions (out of scope — the two-argument shape doesn't fit the current data model)
- Add features not listed here without asking
