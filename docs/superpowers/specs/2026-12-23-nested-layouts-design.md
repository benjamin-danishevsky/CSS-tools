# Nested Layouts (Drill-In) — Design

Date: 2026-12-23
Status: Draft, pending Ben's approval

## Intent

Let people build a fuller, real page in CSS-Tools, not just one container. Today each editor holds one flat container: a grid with items, or a flexbox with items. Real pages nest: a page grid places the header, sidebar, main and footer, and the header is itself a flex row holding a logo, nav and a login button. This feature lets an item become a container of its own, one level deep, so the tool can produce that kind of page and export it as copy-pasteable CSS and nested HTML.

## Goals

- Any item in a page's top-level container can be made into a container of its own: a **grid or a flexbox**. Top-level grid or flex, inner grid or flex, gives all four combinations.
- You edit an inner layout by **drilling in**: double-click the item and the canvas shows only that item's inner container, with the normal grid or flex controls in the sidebar.
- **Exactly one level of nesting.** Items inside an inner container cannot be entered or made into containers.
- At page level, each item **renders its inner layout live**, so the page canvas shows the composed page and matches the exported HTML.
- The code panel exports **the whole page**: one CSS block and one nested HTML tree.
- **Presets work at whichever level you're in.**

## Non-goals

- Nesting deeper than one level. (The data model is generic, see Approaches, but the limit is enforced.)
- Editing inner layouts in place on the page canvas. Editing happens only after drilling in.
- A live page thumbnail or minimap while drilled in (considered and rejected in favour of the Actual-size toggle).
- Converting a container between grid and flex while keeping its children's placement.
- Responsive breakpoints, `minmax()`, a backend: still out of scope per CLAUDE.md.

## Anti-goals (failure even if it technically works)

- The page canvas and the exported CSS/HTML disagree about what the page looks like.
- Undo or Reset loses an inner layout without a way back, or undo in one page changes the other page.
- An existing user's saved grid or flex layout is lost or changed by the upgrade.
- Drill-in is reachable only by mouse (the CLAUDE.md accessibility baseline applies).

## Constraints

From CLAUDE.md, unchanged:
- CSS output is plain, valid, copy-pasteable CSS. No Tailwind, no framework syntax.
- Canvases are real `display: grid` / `display: flex` containers. That applies to nested previews and to inner canvases too. No faking with absolute positioning.
- One source of truth: the store drives the canvas and the code panel.
- Pointer events only, no drag library. No new dependencies are expected; any new one needs Ben's approval first.
- Tailwind for app chrome, inline styles for canvases, CSS variables for theming.
- Desktop only (min 1024px).
- Keyboard-accessible controls, visible focus rings, labelled buttons.
- CLAUDE.md lists features, and this one is not there. Updating CLAUDE.md (data model, architecture, output format) is part of the work and needs Ben's approval as a docs change.

## Approaches considered

1. **Inner layouts stored inside their parent item, editors pointed at "the active layout".** Keep `gridStore` and `flexStore`; give items an optional `inner` layout; move layout logic into pure functions applied to either the root or the entered item. Smallest change that keeps one history per page.
2. **A separate store instance per nested layout.** A store factory plus React context. Smaller component changes, but each inner layout gets its own undo history and save, so deleting or undoing a parent can't restore its inner layout, and the code panel must stitch many stores together. Works against "one source of truth".
3. **Replace both stores with one tree store.** One store holds container nodes; grid vs flex is a property of each container. Cleanest model and opens the door to deeper nesting later, at the cost of rewriting both stores, their saved formats and what the mode switch means.

**Chosen: 3 (Ben's decision).** Recommended was 1; Ben picked 3. The tree is built generically and the one-level limit is enforced by a single rule (see Data model), so lifting the limit later is a rule change, not another rewrite.

## Decisions made by Ben

- Purpose: build a fuller real page in the tool.
- Nesting works in both editors, in all four grid/flex combinations, exactly one level deep.
- Drill-in by double-clicking an item.
- At page level, items show their inner layout as a live preview.
- When drilled in, the inner canvas **fills the canvas area** (not the item's real size).
- An **"Actual size"** toggle in the breadcrumb bar shows the inner layout at the item's real on-page dimensions. (A live page thumbnail was offered and declined.)
- Presets work inside items: the preset menu acts on the current level.
- One tree store replaces `gridStore` and `flexStore` (approach 3).
- The Grid | Flex toolbar switch keeps today's meaning: **two separate pages**, a grid page and a flex page, each with its own contents including inner layouts. Switching never loses work. Today's saved layouts both carry over.
- Container items on the page canvas match the export **strictly** (see Page-level canvas).
- **Undo and redo move the view to where the change happened** (see Store).
- The design doc lives at this path and is not committed until Ben says so.

## Design

### Data model

```ts
type ContainerKind = "grid" | "flex";

// A container: one of the two existing container shapes, plus its items.
type Container =
  | ({ kind: "grid" } & GridContainerSettings & { items: GridItemNode[] })
  | ({ kind: "flex" } & FlexContainerSettings & { items: FlexItemNode[] });

// Today's GridItem / FlexItem fields, plus an optional inner container.
type GridItemNode = GridItem & { inner?: Container };
type FlexItemNode = FlexItem & { inner?: Container };

interface Page { root: Container }            // root.kind is fixed per page

interface LayoutState {
  pages: { grid: Page; flex: Page };          // pages.grid.root.kind === "grid", same for flex
  editingItemId: string | null;               // null = page level (per active page, see below)
  selectedItemId: string | null;
}
```

- `GridContainerSettings` is today's `GridState` minus `items` / `selectedItemId` (columns, rows, gap, alignment, `gridTemplateAreas`). `FlexContainerSettings` is today's `FlexState` minus the same two fields.
- **Depth rule:** an item may have `inner` only if it belongs to a page's root container. One constant (`MAX_NESTING_DEPTH = 1`) and one check enforce this in the store actions, the UI (no "make container" / no drill-in for inner items) and in validation of saved data.
- Item ids stay unique across a whole page (root items and inner items share one id counter per page), so `editingItemId` and `selectedItemId` are unambiguous.
- **My call:** `editingItemId` and `selectedItemId` are kept per page, so switching Grid ↔ Flex and back returns you to where you were. They are not undoable and not saved; a reload starts at page level with nothing selected.

### Store

- One zustand store, wrapped in zundo `temporal` and `persist`, replacing `gridStore` and `flexStore`. `modeStore` stays as is and picks the active page.
- **Undo history is per page.** Undo/redo in the flex page never touches the grid page (today's behaviour). How to get two histories out of one store is left to the builder (e.g. two temporal slices, or one temporal store per page that the tree store delegates to), as long as the behaviour holds and the store stays one source of truth.
- Layout operations (add/remove/update tracks and items, gap, alignment, named areas, flex container properties, move item, presets, reset) become pure functions over a `Container`. The store applies them to the **active container**: the page root, or the entered item's `inner`.
- New actions:
  - `makeContainer(itemId, kind)` — gives a root item an empty inner grid or flex container. Rejected for inner items.
  - `removeContainer(itemId)` — drops an item's inner container (undoable).
  - `enterItem(itemId)` / `exitItem()` — change `editingItemId`. Not undo steps.
- Deleting an item deletes its inner container; undo brings both back (it's one tree, so this comes free).
- **Undo and redo jump to the change (Ben's decision).** Each undo step records the level it changed: page level, or the inner container of a given item. After an undo or redo, the view moves to that level: `editingItemId` becomes `null` for a page-level change, or that item's id for an inner change. Details (my calls):
  - If that item no longer exists after the step (e.g. undoing its creation, or undoing `makeContainer`), the view goes to page level.
  - `makeContainer` / `removeContainer` count as page-level changes.
  - Presets and Reset count as changes to the level they were applied at.
  - The Actual-size view turns off when undo or redo moves the view.
  - The selection is kept if the selected item still exists at the new level, and cleared otherwise.
  - Undo groups (e.g. one track resize = one step) never mix levels, so each step has exactly one level.
  - The recorded level is part of the undo history only; it is not saved and not part of the layout.

### Saving and migration

- New `localStorage` key holding both pages (name left to builder, e.g. `css-tools-layout`), with a `version` field.
- On first load with no new key, read `css-tools-grid-layout` and `css-tools-flex-layout`, convert each into a page with no inner containers, and save under the new key. The old keys are left in place, read-only, as a fallback. Neither old layout may be lost or altered.
- Validation reuses and extends `validate.ts`: bad items are dropped one by one, as today; an `inner` on an item that isn't in the root is discarded; an invalid `inner` is discarded without discarding its item.
- **Fallback order, per page (my call):** each page is loaded on its own, so a corrupt flex page never costs you the grid page. For each page: (1) the page from the new key, if its root container is readable; otherwise (2) that page converted from its old key (`css-tools-grid-layout` or `css-tools-flex-layout`), if readable; otherwise (3) the default page. The old keys are never written or deleted, which is what makes step 2 safe. Because zustand `persist` reads one key, this needs a pre-hydration step or custom storage; which one is left to the builder.
- Id counters are re-seeded from all ids in a page, root and inner (extends `idCounter.ts`).

### Page-level canvas (live preview)

- The existing grid and flex canvases render an item's `inner` container inside the item, as a real nested grid or flex container styled from the store.
- **Strict match with the export (Ben's decision).** An item with an inner container drops the padding and the grid "col / row" caption that plain items have, so its children fill it exactly as they will in the exported HTML. Its colour shows as a thin outline that takes no layout space (e.g. an `outline` or inset `box-shadow`, not a `border`), and its label becomes a small badge in a corner, overlaid on the content (absolutely positioned inside the item, so it takes no layout space). The badge also serves as the "this item has an inner layout" marker. Plain items keep today's look. Inner items, both in the page preview and when drilled in, keep their normal item look, because they are leaves.
- Inner previews are not interactive: pointer events on them go to the parent item. Clicking selects the parent item; dragging moves or resizes the parent item, as today.
- Double-clicking an item enters it. If the item has no inner container, entering shows the empty state below.
- **Keyboard path (my call):** the selected item's sidebar editor gets an "Edit inside" button, and pressing Enter on a focused canvas item enters it. Grid canvas items are not focusable today, so they become focusable for this.

### Drilled-in view

```
 Page › Header                     [ Actual size ]  [ Exit ]
┌──────────────────────────────────────────────────────────┐
│  ┌──────┐   ┌──────────────┐               ┌────────┐    │
│  │ Logo │   │     Nav      │               │ Login  │    │   ← fills the canvas area
│  └──────┘   └──────────────┘               └────────┘    │
└──────────────────────────────────────────────────────────┘
```

- A breadcrumb bar above the canvas: `Page › <item label>`. "Page" and Exit both go back up.
- **Escape exits to page level**, but only when no drag is in progress and no popover or menu (InfoTip, PresetMenu) is open. Those keep their current Escape behaviour.
- **Empty state:** entering an item with no inner container shows two buttons, "Make it a Grid" and "Make it a Flexbox".
- The canvas is the normal grid or flex canvas for the inner container's kind, filling the canvas area.
- The sidebar shows that kind's normal controls. Inner items have no "Edit inside" or "make container" control, and double-clicking them does nothing.
- A "Remove inner layout" action (in the sidebar, my call) returns the item to plain, with a confirm when it has children. Switching kind means remove, then choose again.
- **Actual size toggle:** switches the canvas to render the inner container at the item's current on-page size, with a label like `Header — 912 × 80px`. **View-only (my call):** no drag, resize or selection while it's on; toggling it off returns to the editable fill view.
- **How the size is measured (my call):** the page canvas isn't mounted while drilled in, so turning Actual size on renders the whole page preview off-screen (hidden, at the size the page canvas would have in the canvas area), measures the entered item's box, and shows the inner container at that size. The measurement is taken fresh each time the toggle turns on. Because the view is read-only, nothing can change while it's showing, so it never goes stale, and it works after a Grid ↔ Flex switch too. It also re-measures if the window is resized while the view is on.

### Toolbar

- **Presets** act on the current level. At page level the menu shows the active page's presets and replaces the whole page, inner containers included, as one undo step (today's behaviour, extended). Drilled in, the menu shows the presets for the inner container's kind (grid presets inside a grid, flex presets inside a flex) and replaces only that inner container.
- **Reset (my call)** follows the same rule: at page level it resets the page; drilled in, it resets the inner container to an empty container of the same kind.
- Undo/redo act on the active page's history at any level.

### Output

- The code panel always shows **the whole active page**, at any level.
- **CSS:** the root container keeps `.container`. Root items keep `.item-N`. An item that is also a container gets its container properties (`display`, tracks or flex properties, gap, alignment) in the **same** `.item-N { … }` rule as its placement. Inner items are named `.item-N-M`, and each inner item's rule follows the existing grid or flex item rules.
- **HTML:** nested divs matching the class names:

```html
<div class="container">
  <div class="item-1">
    <div class="item-1-1">Logo</div>
    <div class="item-1-2">Nav</div>
  </div>
  <div class="item-2">Main</div>
</div>
```

  An item that is a container shows its children instead of its label.
- **Explain:** the page description as today, then one short paragraph per inner container ("Inside Header: a flex row…"), reusing `explainLayout` / `explainFlexLayout`.
- Validation criterion 1 from CLAUDE.md applies to the whole nested page: pasting the CSS and HTML into a blank file reproduces the page canvas.

### Tests

Per the project's TDD rules (each test shown failing first):
- Unit: the tree operations (each layout operation on root and on inner containers), the depth rule, migration from the two old keys (including corrupt and missing data, and the per-page fallback order), validation of nested saves, id re-seeding across levels, nested CSS, HTML and Explain output, per-page undo isolation, and undo/redo moving the view to the changed level (including when that item no longer exists).
- Component: drill-in by double-click, Enter and the "Edit inside" button; the empty state; breadcrumb and Escape (including Escape during a drag); presets and Reset at each level; the Actual-size toggle being view-only and showing the measured size; inner previews not intercepting clicks; container items having no padding or caption and showing the badge.
- E2E: build a grid page, enter the header, make it a flex, load the navbar preset, exit, see it in the page preview and the exported HTML; nested layouts and both pages survive a reload; a user with old saved layouts sees them after the upgrade.
- Existing tests that cover the replaced stores will need to change. Which ones, and how, goes in the plan for Ben's approval, per the project's rule on touching passing tests.

## Left to the builder

- Exact names of types, files, the new store and the new storage key.
- How the store provides two independent undo histories.
- How the grid and flex components get their container (props, context or selector hook), as long as the store stays the single source of truth.
- Exact styling of the breadcrumb bar, empty state, container marker and Actual-size label, within the playful, colourful style and the theme variables.
- The order of increments (Ben approves after each, per `~/projects/CLAUDE.md`).
