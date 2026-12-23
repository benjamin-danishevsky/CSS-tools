# CSS-Tools — Visual CSS Grid and Flexbox Editor

## What this is
A single-page React app with two editors, switched from the toolbar (Grid | Flexbox):
- **Grid** — visually build CSS Grid layouts by dragging, resizing, and placing items on a grid canvas.
- **Flexbox** — set container and item flex properties and drag items to reorder them on a flex canvas.

The output is copyable CSS and HTML. The chosen mode and both layouts are saved in `localStorage` and restored on reload. No backend. No auth. Ship as static files.

## Stack
- React 19 + Vite
- TypeScript (strict mode)
- Tailwind CSS 3 for app chrome only (NOT for the grid output — output must be plain CSS)
- zustand for state: one store per editor (`gridStore`, `flexStore`) plus a tiny `modeStore`; no prop drilling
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
    ErrorBoundary.tsx # Catches a crash in one panel; App wraps both canvases and the code panel.
    ErrorFallback.tsx # "Something went wrong in the <name>." with a Try again button.
    InfoTip.tsx      # Accessible "info" popover with a plain-language definition (hover/focus).
    GlossaryVisual.tsx # Small static diagram for each glossary term, shown inside InfoTip.
  store/
    gridStore.ts     # Grid editor state (temporal undo + persist to "css-tools-grid-layout").
    flexStore.ts     # Flex editor state, presets (temporal undo + persist to "css-tools-flex-layout").
    modeStore.ts     # Active editor ("grid" | "flex"), saved to "css-tools-mode". Not undoable.
    storeHelpers.ts  # Shared persist/undo setup for both stores (history actions, replaceLayout).
  lib/
    cssGenerator.ts  # Pure function: gridState → CSS string. No side effects.
    htmlGenerator.ts # Pure function: gridState → HTML string with matching class names.
    gridParser.ts    # parseTrackString(input, makeId): "1fr 200px auto" → tracks (builds the grid presets).
    formatSize.ts    # sizeToCSS(): one formatter for track sizes and flex-basis.
    validate.ts      # Shared type guards/sanitisers for saved layouts (isOneOf, toSize, ...).
    usePointerDrag.ts # Pointer drag hook: capture, primary button only, cancel on Escape/pointercancel.
    flexCssGenerator.ts  # Pure function: flexState → CSS string.
    flexHtmlGenerator.ts # Pure function: flexState → HTML string (shares htmlGenerator's code).
    explainFlexLayout.ts # Pure function: flexState → plain-English sentences (Explain tab in Flex mode).
    flexDragMath.ts  # Pure hit-testing for flex drag-to-reorder (on-screen rects).
    itemColors.ts    # Item colour palette shared by both editors.
    idCounter.ts     # maxIdNumber(): re-seeds id counters after a saved layout is restored.
    dragMath.ts      # Pure hit-testing/geometry helpers for pointer drag and track resize.
    explainLayout.ts # Pure function: gridState → plain-English description (Explain tab).
    glossary.ts      # Glossary terms and definitions used by InfoTip.
    useTheme.ts      # Dark/light toggle hook; persists preference in localStorage.
  types/
    grid.ts          # GridState, GridItem, TrackDefinition types; each string union comes from a const array (TRACK_UNITS, ALIGNMENT_VALUES, ...).
    flex.ts          # FlexState, FlexItem, FlexPresetKey types; unions from const arrays (FLEX_DIRECTIONS, ...).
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
- `gridStore.ts` — all actions produce correct state transitions, undo/redo works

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
