# Flexbox Builder Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a Flexbox editor next to the Grid editor. A Grid | Flex switch in the toolbar swaps the canvas, sidebar and code output, and each mode keeps its own layout, undo history and presets. The app is renamed CSS-Tools, both layouts and the chosen mode survive a reload, and the canvases and code panel are wrapped in an ErrorBoundary.

**Architecture:** A second zustand store (`flexStore`) with its own zundo history mirrors `gridStore`. A tiny `modeStore` picks which editor is active. Pure functions (`flexCssGenerator`, `flexHtmlGenerator`, `explainFlexLayout`, `flexDragMath`) turn flex state into CSS, HTML and plain English. New `FlexCanvas` and `FlexSidebar` components sit beside the grid ones. `Toolbar`, `PresetMenu` and `CodePanel` read `modeStore` and route to the active store. The canvas is a real `display: flex` container, and items are reordered by pointer drag.

**Tech Stack:** React 19, TypeScript strict, zustand 5 + zundo 2, Tailwind 3 (app chrome only), Vitest + RTL, Playwright. No new dependencies.

**Spec:** No separate spec doc. The requirements are the "Flexbox builder" choice made in conversation on 2026-12-23, plus the project rules in `CLAUDE.md`. Ben's decisions are listed under **Decisions** at the end.

## Global Constraints

- CSS output is valid, copy-pasteable plain CSS. No Tailwind classes or framework syntax in the output.
- The canvas IS a CSS flex container styled from the store. Don't fake layout with absolute positioning.
- One source of truth: `flexStore` drives both the flex canvas and the code panel.
- Pointer events only for drag. No drag library. No new npm dependencies.
- Tailwind for app chrome. Inline styles plus existing CSS variables (`var(--color-*)`) for colours. No CSS-in-JS.
- Desktop-only (min 1024px). No responsive breakpoints.
- All controls keyboard-accessible, with visible focus rings and labelled buttons.
- Grid mode behaviour and every existing test stay unchanged. Existing test files are not edited, except the two brand-name assertions changed by Task 1b (approved by Ben with the rename).
- TDD: show each new test failing before implementing it.
- Never start a web server. E2E and visual checks run only after Ben starts `npm run dev`.
- Commits: Ben approved frequent, small commits on branch `feat/flexbox-builder`. The admin commits after **each task** passes its tests (workers never run git). Each message has a summary line of 50 characters or fewer, then bullets explaining what the commit changes and why. No `Co-Authored-By` line. The plan file is not committed.

## Review Focus

1. **Mode isolation:** undo, redo and reset in Flex mode must not touch the grid layout, and vice versa. Switching modes keeps both layouts. → tests in Task 2 and Task 7.
2. **Bad numeric input:** typing `-3`, an empty field or `abc` into grow, shrink, basis or gap must not produce invalid CSS such as `flex: NaN 1 auto` → clamp in store (Task 2).
3. **Reverse directions and wrap:** dragging an item onto another in `row-reverse` or wrapped layouts moves it to the item it was dropped on, not a mirrored index → hit-testing uses on-screen rects (Task 5, Task 8).
4. **Empty layout:** removing every item gives a valid `.container` rule, no item rules, an empty-state message on the canvas and an Explain sentence → Tasks 3, 4, 8.
5. **No-op actions:** `moveItem(i, i)`, out-of-range moves and selecting an item must not add an undo step, so Undo never appears to "do nothing". This needs zundo's `equality` option, because `partialize` alone does not stop a save (Task 2, Task 8).
6. **Reorder with `order` set:** if any item has a non-zero `order`, dragging or moving changes source order with no visible effect. So drag and Move are disabled with a hint while any `order ≠ 0` (Task 6, Task 8).
7. **Stale selection:** undoing `addItem` can leave `selectedItemId` pointing at a missing item. The sidebar and canvas treat a missing item as "nothing selected" (Task 6).
8. **Saved data that no longer fits:** a corrupt, hand-edited or wrong-shaped saved layout must load the default layout, not crash or blank the page (Task 2, Task 2b).
9. **Duplicate ids after reload:** ids come from in-memory counters that restart at 0. After restoring a layout containing `track-6`, adding a track must not create a second `track-1`. Counters are re-seeded from the restored ids (Task 1, Task 2, Task 2b).

---

## Agent topology

**Administrator** = the main Claude session. It owns shared contracts, launches each wave's agents in parallel (one message, several Agent calls), runs wave gates, and is the only one who runs git. It reports to Ben at each gate.

**Workers** each get exactly one task, a list of the only files they may create or edit, the task text and the Interfaces block. Workers never run git, never edit files outside their list, and stop and report if they need another file. Each worker's brief also repeats these TypeScript rules from `tsconfig.app.json`: use `import type` for type-only imports (`verbatimModuleSyntax`), no enums (`erasableSyntaxOnly`), and no unused locals or parameters. `npm run typecheck` only covers `src/`, so workers must keep test files type-correct by hand.

| Wave | Runs | Tasks (agent type) |
|---|---|---|
| 0 | Admin alone | Task 1: shared contracts · Task 1b: rename to CSS-Tools |
| 1 | 6 in parallel | Task 2 flex store + saving (`javascript-typescript:typescript-pro`) · Task 2b grid layout saving (`javascript-typescript:typescript-pro`) · Task 3 generators (`javascript-typescript:typescript-pro`) · Task 4 explain + glossary (`javascript-typescript:typescript-pro`) · Task 5 drag math (`javascript-typescript:typescript-pro`) · Task 5b ErrorBoundary (`frontend-mobile-development:frontend-developer`) |
| 2 | 3 in parallel, then admin | Task 6 FlexSidebar (`frontend-mobile-development:frontend-developer`) · Task 7 shell routing: Toolbar/PresetMenu/CodePanel (`frontend-mobile-development:frontend-developer`) · Task 8 FlexCanvas (`frontend-mobile-development:frontend-developer`) · then **Task 9** App wiring + integration test (admin, after 6–8 pass) |
| 3 | Admin alone | Task 10: E2E, CLAUDE.md, visual check, design review |

**Wave gate** (admin, after every wave):
1. `npm test`, `npm run typecheck` and `npm run lint` all pass.
2. `git status` shows only the files the wave's tasks list. Anything else is reported to Ben.
3. Launch a `comprehensive-review:code-reviewer` agent on the wave's diff. Send each blocker back to the worker that owns the file by continuing that worker with `SendMessage` (using its agent id), or, if it can't be resumed, start a fresh agent of the same type with the same file list.
4. Commit each task of the wave separately (see Global Constraints). Then run a post-wave review that checks the wave against this plan (every requirement and test implemented as specified, nothing extra), fix every issue it finds, re-run step 1, and commit the fixes. Ben approved continuing straight on through Wave 3 without stopping at each gate; the admin only stops when Ben is needed (starting the dev server) or something blocks.

After Wave 2 (once Task 9 has wired `App.tsx`), and again in Wave 3: Ben starts the dev server, then the admin runs the visual check (Playwright screenshots at 1440px and 1024px, no console errors or warnings). In Wave 3, run `/design-review`.

---

### Task 1: Shared contracts (Admin, Wave 0)

**Files:**
- Create: `src/types/flex.ts`, `src/store/modeStore.ts`, `src/lib/itemColors.ts`, `src/lib/idCounter.ts`
- Modify: `src/store/gridStore.ts:21-32` (replace the local `ITEM_COLORS` array with an import from `../lib/itemColors`; no other change)
- Test: `tests/unit/modeStore.test.ts`, `tests/unit/idCounter.test.ts`

**Interfaces — Produces (frozen after this task; every worker builds against these):**

```ts
// src/types/flex.ts
export type FlexDirection = "row" | "row-reverse" | "column" | "column-reverse";
export type FlexWrap = "nowrap" | "wrap" | "wrap-reverse";
export type FlexJustifyContent =
  "flex-start" | "flex-end" | "center" | "space-between" | "space-around" | "space-evenly";
export type FlexAlignItems = "flex-start" | "flex-end" | "center" | "stretch" | "baseline";
export type FlexAlignContent =
  "flex-start" | "flex-end" | "center" | "stretch" | "space-between" | "space-around" | "space-evenly";
export type FlexBasisUnit = "auto" | "px" | "%";
export interface FlexBasis { value: number; unit: FlexBasisUnit }

export interface FlexItem {
  id: string;
  label: string;
  color: string;
  grow: number;
  shrink: number;
  basis: FlexBasis;
  order: number;
  alignSelf?: FlexAlignItems;
}

export interface FlexState {
  direction: FlexDirection;
  wrap: FlexWrap;
  justifyContent: FlexJustifyContent;
  alignItems: FlexAlignItems;
  alignContent: FlexAlignContent;
  gap: { row: number; column: number };
  items: FlexItem[];
  selectedItemId: string | null;
}

export type FlexContainerProperty =
  "direction" | "wrap" | "justifyContent" | "alignItems" | "alignContent";

export type FlexPresetKey =
  "flex-navbar" | "flex-centered" | "flex-card-wrap" | "flex-sidebar" | "flex-equal-columns";

export interface FlexActions {
  setContainer: <K extends FlexContainerProperty>(property: K, value: FlexState[K]) => void;
  setGap: (gap: Partial<FlexState["gap"]>) => void;
  addItem: () => void;
  updateItem: (id: string, update: Partial<Omit<FlexItem, "id">>) => void;
  removeItem: (id: string) => void;
  moveItem: (fromIndex: number, toIndex: number) => void;
  selectItem: (id: string | null) => void;
  reset: () => void;
  loadPreset: (preset: FlexPresetKey) => void;
  undo: () => void;
  redo: () => void;
}
export type FlexStore = FlexState & FlexActions;

// src/store/modeStore.ts
export type EditorMode = "grid" | "flex";
export const MODE_STORAGE_KEY = "css-tools-mode";
export const useModeStore: UseBoundStore<StoreApi<{ mode: EditorMode; setMode: (m: EditorMode) => void }>>;

// src/lib/itemColors.ts
export const ITEM_COLORS: readonly string[]; // the exact 10 hex values now in gridStore.ts, same order

// src/lib/idCounter.ts
/** Highest N among ids shaped `${prefix}N`; 0 when none match. Used to re-seed id counters after a layout is restored. */
export function maxIdNumber(ids: readonly string[], prefix: string): number;

// Storage keys (each store file declares its own constant):
// "css-tools-mode" (modeStore), "css-tools-grid-layout" (gridStore), "css-tools-flex-layout" (flexStore)
```

- [ ] **Step 1: Create branch** `git checkout -b feat/flexbox-builder`
- [ ] **Step 2: Write failing tests** in `tests/unit/modeStore.test.ts`:
  - `defaults to "grid" when nothing is stored`: `localStorage.clear()`, re-import with `vi.resetModules()`, expect `useModeStore.getState().mode === "grid"`.
  - `restores "flex" from localStorage`: set `localStorage["css-tools-mode"] = "flex"`, re-import, expect `"flex"`.
  - `ignores an invalid stored value`: stored `"banana"` → `"grid"`.
  - `setMode persists`: `setMode("flex")` → `localStorage.getItem("css-tools-mode") === "flex"`.
  - idCounter: `maxIdNumber(["track-2", "track-10", "item-99", "track-x"], "track-") === 10`; `maxIdNumber([], "track-") === 0`; `maxIdNumber(["flex-item-3"], "item-") === 0` (prefix must match from the start).
- [ ] **Step 3: Run** `npx vitest run tests/unit/modeStore.test.ts` → FAIL (module not found).
- [ ] **Step 4: Implement** the three files above. `modeStore` reads localStorage once at creation inside `try/catch`, and anything other than `"grid"`/`"flex"` means `"grid"`. It is plain zustand, not temporal, so switching modes is never an undo step.
- [ ] **Step 5: Run** the new test (PASS), then `npm test` and `npm run typecheck` (all existing tests still PASS after the `ITEM_COLORS` move).
- [ ] **Step 6: Commit** in two parts: `refactor: move item colors to a shared module` (only the `ITEM_COLORS` move), then `feat(flex): add flex types, mode store, id helper`.

---

### Task 1b: Rename the app to CSS-Tools (Admin, Wave 0)

**Files:** Modify `src/components/Toolbar/Toolbar.tsx:33`, `index.html:7` · Test: modify `tests/component/App.test.tsx:6-8`, `tests/component/Toolbar.test.tsx:17-19` (Ben approved changing these with the rename)

Not renamed: the `package.json` name and the existing localStorage key `gridcraft-theme` (renaming it would reset saved theme choices). New keys use the `css-tools-` prefix.

- [ ] **Step 1:** Change both test assertions to `getByText("CSS-Tools")` (test names: "renders the CSS-Tools heading"/"brand"). **Step 2: Run** them → FAIL.
- [ ] **Step 3:** Change the `<h1>` text and the `<title>` to `CSS-Tools`. **Step 4: Run** `npm test` → PASS.
- [ ] **Step 5: Commit** `chore: rename app from GridCraft to CSS-Tools`. Then the Wave 0 gate.

---

### Task 2: `flexStore` with presets and undo (Wave 1)

**Files:** Create `src/store/flexStore.ts` · Test `tests/unit/flexStore.test.ts`

**Interfaces:**
- Consumes: `FlexState`, `FlexStore`, `FlexPresetKey`, `FlexItem` from `src/types/flex.ts`; `ITEM_COLORS` from `src/lib/itemColors.ts`.
- Produces: `export const useFlexStore` (`create<FlexStore>()(temporal(...))`, same shape as `useGridStore`, so `useFlexStore.temporal` exists). Item ids are `flex-item-N`.

**Requirements:**
- Initial state: `direction "row"`, `wrap "nowrap"`, `justifyContent "flex-start"`, `alignItems "stretch"`, `alignContent "stretch"`, `gap {row: 8, column: 8}`, `selectedItemId null`, and 3 items labelled `Item 1`, `Item 2`, `Item 3`, each `grow 0, shrink 1, basis {value: 0, unit: "auto"}, order 0`, colours `ITEM_COLORS[0..2]`.
- `addItem` appends `Item N`, where N = `items.length + 1`, with the defaults above.
- `updateItem` sanitises: `grow`, `shrink`, `basis.value` and gap values that are non-finite or negative become `0`; `order` becomes `Math.trunc(order)` or `0` if non-finite (negatives are allowed); `label` is stored as given.
- `setGap` sanitises the same way.
- `moveItem(from, to)`: if either index is out of range or `from === to`, **don't call `set`** (no undo step). Otherwise splice the item from `from` into `to`.
- `removeItem` clears `selectedItemId` if it pointed at the removed item.
- `loadPreset` sets `{...initialState(), ...preset()}`, which also clears the selection.
- **Saving:** wrap the store creator in zustand's `persist` (`zustand/middleware`) *inside* `temporal`: `create<FlexStore>()(temporal(persist(creator, persistOptions), temporalOptions))`. `persistOptions`: `name: "css-tools-flex-layout"`, `version: 1`, `partialize` = every `FlexState` field except `selectedItemId`, and a `merge(persisted, current)` that returns `current` unless `persisted` passes `isFlexLayout(persisted)`. That function is exported from the store file and checks: known enum values, `items` an array of objects with string `id`/`label`/`color`, finite non-negative `grow`/`shrink`/`basis.value`, a valid `basis.unit`, and a finite `order`. When restoring succeeds, `merge` re-seeds the item counter with `maxIdNumber(items.map(i => i.id), "flex-item-")`. Right after `create`, call `useFlexStore.temporal.getState().clear()`, so restoring is never an undo step.
- zundo `limit: 50`; `partialize` returns everything except `selectedItemId`; **and `equality: shallow`** (`import { shallow } from "zustand/shallow"`). zundo saves a history entry on every `set()` unless `equality` (or `diff`) says nothing changed. Because `partialize` keeps `items` and `gap` by reference, shallow equality makes selection-only changes and no-op sets free.
- Presets (label → state overrides):
  - `flex-navbar`: `justifyContent "space-between"`, `alignItems "center"`, items `Logo`, `Links`, `Sign in` (all `0 1 auto`).
  - `flex-centered`: `justifyContent "center"`, `alignItems "center"`, one item `Card` with `0 1 300px`.
  - `flex-card-wrap`: `wrap "wrap"`, `gap {16,16}`, items `Card 1`…`Card 6`, each `1 1 200px`.
  - `flex-sidebar`: items `Sidebar` `0 0 240px` and `Main` `1 1 0px`.
  - `flex-equal-columns`: `gap {16,16}`, items `Column 1`…`Column 3`, each `1 1 0px`.

- [ ] **Step 1: Write failing tests** (`beforeEach`: `reset()` then `useFlexStore.temporal.getState().clear()`):
  - `initial state has 3 items with flex 0 1 auto`: `items.length === 3`, `items[0]` matches `{label: "Item 1", grow: 0, shrink: 1, basis: {value: 0, unit: "auto"}, order: 0}`.
  - `addItem appends "Item 4"`.
  - `updateItem clamps negative and NaN`: `updateItem(id, {grow: -2, shrink: NaN, basis: {value: -10, unit: "px"}})` → `grow 0, shrink 0, basis {0, "px"}`.
  - `updateItem truncates order but keeps negatives`: `{order: -1.7}` → `-1`.
  - `setGap clamps`: `setGap({row: -5})` → `gap.row === 0`.
  - `moveItem reorders`: labels after `moveItem(0, 2)` are `["Item 2", "Item 3", "Item 1"]`.
  - `moveItem no-op adds no undo step`: `moveItem(1, 1)` and `moveItem(0, 9)` → `temporal.pastStates.length === 0`.
  - `removeItem clears selection`.
  - `undo restores previous state; selection changes are not undo steps`: `selectItem(id)` → `pastStates.length === 0`; `addItem(); undo()` → 3 items.
  - `loadPreset("flex-card-wrap")` → `wrap "wrap"`, 6 items, `items[0].basis` equals `{value: 200, unit: "px"}`, `selectedItemId null`.
  - `each preset key loads without throwing`: loop over all 5 keys.
  - Saving (separate `describe`, each test does `localStorage.clear()`, optionally seeds storage, then `vi.resetModules()` and `await import(...)`):
    - `writes layout to localStorage`: after `addItem()`, `JSON.parse(localStorage["css-tools-flex-layout"]).state.items.length === 4`, and the saved state has no `selectedItemId`.
    - `restores a saved layout on load`: seed `{state: {...defaults, direction: "column", items: [one item with id "flex-item-7"]}, version: 1}` → `direction === "column"`, 1 item, `temporal.pastStates.length === 0`.
    - `re-seeds ids after restore`: after that restore, `addItem()` → new id is `flex-item-8`.
    - `falls back to defaults on corrupt data`: seed `"{not json"` → 3 default items, no throw.
    - `falls back to defaults on wrong shape`: seed `{state: {items: "nope"}, version: 1}` → 3 default items.
  - `flex store is independent of grid store`: first `useGridStore.getState().reset()` and `useGridStore.temporal.getState().clear()`, then `useGridStore.getState().addItem(); useFlexStore.getState().undo()` → grid still has 1 item.
- [ ] **Step 2: Run** `npx vitest run tests/unit/flexStore.test.ts` → FAIL (module not found).
- [ ] **Step 3: Implement** `src/store/flexStore.ts`, copying the `temporalStore` holder pattern from `gridStore.ts:543-548,673-674`, with the `equality` option and `persist` added.
- [ ] **Step 4: Run** → PASS. **Report to admin**; do not commit.

---

### Task 2b: Save the grid layout across reloads (Wave 1)

**Files:** Modify `src/store/gridStore.ts` · Test: create `tests/unit/gridPersistence.test.ts` (the existing `gridStore.test.ts` is not edited and must still pass)

**Interfaces:** Consumes `maxIdNumber` (Task 1). Produces `export function isGridLayout(value: unknown): boolean` from `gridStore.ts`. `useGridStore`'s public shape does not change.

**Requirements:** Same approach as Task 2's saving: `temporal(persist(creator, persistOptions), existingTemporalOptions)`, with `name: "css-tools-grid-layout"`, `version: 1`, and `partialize` = the same fields the temporal `partialize` already lists at `gridStore.ts:658-668`. `merge` accepts only data passing `isGridLayout`: non-empty `columns`/`rows` arrays of `{id: string, value: finite ≥ 0, unit in TrackUnit}`, finite non-negative gaps, known alignment values, `items` with integer start < end lines, and `gridTemplateAreas` null or `string[][]`. Otherwise it keeps the defaults. On a successful restore, re-seed `trackCounter` with `maxIdNumber(ids, "track-")` over both columns and rows, and `itemCounter` with `maxIdNumber(itemIds, "item-")`. After `create`, call `useGridStore.temporal.getState().clear()`. Leave the zundo options untouched (the selection undo bug stays, per Decision 6).

- [ ] **Step 1: Write failing tests** (same reset/`vi.resetModules()` pattern as Task 2's saving tests):
  - `writes layout to localStorage` after `addColumn()`: the saved `state.columns.length === 4`.
  - `restores a saved layout on load`: seed the `holy-grail` preset's state (obtained by `loadPreset` in a first import, then copying `localStorage`) → after re-import, `columns.map(c => c.unit)` equals the preset's, and `temporal.pastStates.length === 0`.
  - `re-seeds ids after restore`: seed a layout whose tracks use ids `track-1`…`track-6` → after re-import, `addRow()` creates `track-7`, and all track ids are unique.
  - `falls back to defaults on corrupt data` (`"{not json"`) and `on wrong shape` (`{state: {columns: []}, version: 1}`) → 3×3 default.
  - `reset() overwrites the saved layout`: after `addColumn(); reset()`, the saved `state.columns.length === 3`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** the new file **and** `tests/unit/gridStore.test.ts` plus `tests/component` → PASS. Report to admin.

---

### Task 3: Flex CSS and HTML generators (Wave 1)

**Files:** Create `src/lib/flexCssGenerator.ts`, `src/lib/flexHtmlGenerator.ts` · Test `tests/unit/flexCssGenerator.test.ts`, `tests/unit/flexHtmlGenerator.test.ts`

**Interfaces:** Consumes `FlexState`. Produces `generateFlexCSS(state: FlexState): string` and `generateFlexHTML(state: FlexState): string`.

**Output rules:**
- The container always emits `display: flex;`, `flex-direction`, `flex-wrap` and gap (`gap: Npx;` when row and column are equal, otherwise `row-gap` + `column-gap`, as in `cssGenerator.ts:28-33`).
- Omit `justify-content` when it is `flex-start` and `align-items` when it is `stretch`. Omit `align-content` when it is `stretch` **or** when `wrap === "nowrap"` (it has no effect on one line).
- Each item emits `.item-N { flex: G S B; }`, where B is `auto` or `${value}${unit}`, plus `order: N;` when non-zero and `align-self: X;` when set. Items are numbered by array position. A blank line separates rules, as in the grid generator.
- HTML: identical structure to `htmlGenerator.ts` (`<div class="container">`, `  <div class="item-N">label</div>`), with labels HTML-escaped. Re-implement the 4-line `escapeHtml` locally, because the grid file doesn't export it.

- [ ] **Step 1: Write failing tests**, each building the state inline (no store import):
  - `default state` → exactly
    ```
    .container {
      display: flex;
      flex-direction: row;
      flex-wrap: nowrap;
      gap: 8px;
    }

    .item-1 {
      flex: 0 1 auto;
    }
    ```
    (with one item).
  - `unequal gap emits row-gap and column-gap`.
  - `non-default justify/align are emitted`: `justifyContent "space-between"`, `alignItems "center"` → both lines present.
  - `align-content omitted when nowrap, emitted when wrap`: `alignContent "center"` with `nowrap` → absent; with `wrap` → `align-content: center;`.
  - `item basis units`: `{200,"px"}` → `flex: 1 1 200px;`, `{50,"%"}` → `50%`.
  - `order and align-self only when set`: `order 2, alignSelf "flex-end"` → both lines; `order 0` → no `order:` line.
  - `no items` → output ends with the container's `}` and contains no `.item-`.
  - HTML: `escapes labels`: label `<b>&"` → `&lt;b&gt;&amp;&quot;`; `no items` → `<div class="container">\n</div>`.
- [ ] **Step 2: Run** both files → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** → PASS. Report to admin.

---

### Task 4: Plain-English explanation and glossary terms (Wave 1)

**Files:** Create `src/lib/explainFlexLayout.ts` · Modify `src/lib/glossary.ts` (add keys only) · Test `tests/unit/explainFlexLayout.test.ts`, `tests/unit/flexGlossary.test.ts` (create; the existing `tests/unit/glossary.test.ts` is not edited)

**Interfaces:** Produces `explainFlexLayout(state: FlexState): string[]`. Extends `TermKey` with `"flex-direction" | "flex-wrap" | "flex-grow" | "flex-shrink" | "flex-basis" | "order" | "flex-justify-content" | "flex-align-items" | "flex-align-content" | "flex-gap" | "flex-align-self"`, each with a `GLOSSARY` entry `{term, short}` worded for flexbox. The existing `gap`, `justify-content`, `align-items` and `self-align` entries describe grid cells, so the flex sidebar must not reuse them. `GlossaryVisual.tsx` is not touched; new keys fall through to its `default` case.

**Exact sentences (in this order):**
1. Direction: `row` → `Items flow in a row, left to right.` · `row-reverse` → `Items flow in a row, right to left.` · `column` → `Items flow in a column, top to bottom.` · `column-reverse` → `Items flow in a column, bottom to top.`
2. Wrap: `nowrap` → `Items stay on one line, even if they run out of room.` · `wrap` → `Items wrap onto new lines when they run out of room.` · `wrap-reverse` → `Items wrap onto new lines, with new lines stacking in reverse.`
3. Gap: `There is a 8px gap between items.` Unequal gaps depend on the axis. For `row`/`row-reverse`: `There is a ${column}px gap between items and ${row}px between lines.` For `column`/`column-reverse`: `There is a ${row}px gap between items and ${column}px between lines.`
4. One sentence each for non-default `justifyContent`, `alignItems` and (wrap only) `alignContent`. The implementer writes the wording; it must name the CSS value.
5. Per item: grow 0 → `"${label}" keeps its starting size and does not grow.` · grow > 0 → `"${label}" grows to take ${grow} share(s) of the spare space.`
6. No items → `No items yet — add one to see how flexbox arranges it.`

- [ ] **Step 1: Write failing tests:** default state → first 3 sentences exactly as above; each direction value; `wrap-reverse`; an item with `grow 2` → `"A" grows to take 2 share(s) of the spare space.`; empty items → last sentence is the empty message; `justifyContent "center"` → some sentence contains `center`; unequal gap `{row: 4, column: 12}` with `direction "row"` → `There is a 12px gap between items and 4px between lines.`, and with `direction "column"` → `There is a 4px gap between items and 12px between lines.` Glossary test (`flexGlossary.test.ts`): each of the 11 new keys has a non-empty `term` and `short`.
- [ ] **Step 2: Run** → FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** the new tests **and** `npx vitest run tests/component` (InfoTip still renders) → PASS. Report to admin.

---

### Task 5: Drag hit-testing for reorder (Wave 1)

**Files:** Create `src/lib/flexDragMath.ts` · Test `tests/unit/flexDragMath.test.ts`

**Interfaces:** Produces:
```ts
export interface ItemRect { index: number; left: number; top: number; right: number; bottom: number }
export function findDropIndex(rects: ItemRect[], x: number, y: number): number | null;
```
Returns the `index` of the rect containing `(x, y)`. Right and bottom edges are exclusive, as in `dragMath.ts`. Returns `null` when the point is in no rect. Rects come from the DOM in their *on-screen* positions, so reverse and wrapped layouts need no special case.

- [ ] **Step 1: Write failing tests:** point inside the second rect → its index; point on a shared edge → the right-hand rect; point in a gap between rects → `null`; empty array → `null`; rects listed in visual order opposite to index order (simulating `row-reverse`: index 0 at x 200–300, index 1 at x 0–100), point x=50 → `1`.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS. Report to admin.

---

### Task 5b: ErrorBoundary and ErrorFallback (Wave 1)

**Files:** Create `src/components/ErrorBoundary.tsx`, `src/components/ErrorFallback.tsx` · Test `tests/component/ErrorBoundary.test.tsx`

These sit at the paths `~/projects/CLAUDE.md` names (`components/ErrorBoundary`, `components/ErrorFallback`). Imports are relative, because the repo has no `@` alias and adding one is a config change outside this plan.

**Interfaces:** Produces:
```ts
export interface ErrorFallbackProps { error: Error; resetErrorBoundary: () => void; name: string }
export default function ErrorFallback(props: ErrorFallbackProps): JSX.Element;
export default class ErrorBoundary extends React.Component<{ name: string; children: React.ReactNode; FallbackComponent?: React.ComponentType<ErrorFallbackProps> }, { error: Error | null }>;
```
`ErrorBoundary` uses `getDerivedStateFromError` and renders `FallbackComponent` (default `ErrorFallback`) when it catches an error. `resetErrorBoundary` clears the error so the children render again. `ErrorFallback` is `role="alert"`, `data-testid="error-fallback"`, with the text `Something went wrong in the ${name}.` and a `Try again` button. It uses the existing CSS variables (`--color-danger`, `--color-bg-secondary`).

- [ ] **Step 1: Write failing tests** (silence the expected React error with `vi.spyOn(console, "error").mockImplementation(() => {})`):
  - Renders children when nothing throws.
  - A child that throws → `error-fallback` shows `Something went wrong in the canvas.` (`name="canvas"`) and siblings outside the boundary still render.
  - `Try again` after the child stops throwing (toggle a module-level flag) → the child renders again.
  - A custom `FallbackComponent` is used when given.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS. Report to admin.

---

### Task 6: `FlexSidebar` (Wave 2)

**Files:** Create `src/components/FlexSidebar/FlexSidebar.tsx`, `FlexContainerControls.tsx`, `FlexItemList.tsx`, `index.ts` (default export `FlexSidebar`) · Test `tests/component/FlexSidebar.test.tsx`

**Interfaces:** Consumes `useFlexStore` (Task 2) and `InfoTip` with the new `TermKey`s (Task 4). Produces a default-exported `FlexSidebar` with no props, `w-[280px]` like `Sidebar.tsx`.

**Controls (test ids):**
- Container: `<select>` elements `flex-direction-select`, `flex-wrap-select`, `flex-justify-select`, `flex-align-items-select` and `flex-align-content-select`. Align-content is `disabled` with a hint "Only applies when wrapping" while `wrap === "nowrap"`. Number inputs `flex-gap-row` and `flex-gap-column`.
- Items: `flex-add-item-btn`; one `flex-item-row` per item (click or Enter selects it).
- Selected-item editor: `flex-item-label`, `flex-item-grow`, `flex-item-shrink`, `flex-item-basis-value`, `flex-item-basis-unit` (value input disabled when unit is `auto`), `flex-item-order`, `flex-item-align-self` (first option `""` = not set), `flex-item-move-up` and `flex-item-move-down` (keyboard alternative to drag; disabled at the ends), and `flex-item-remove`.
- InfoTip keys: direction → `flex-direction`, wrap → `flex-wrap`, justify → `flex-justify-content`, align-items → `flex-align-items`, align-content → `flex-align-content`, gap → `flex-gap`, grow → `flex-grow`, shrink → `flex-shrink`, basis → `flex-basis`, order → `order`, align-self → `flex-align-self`. Never use the grid keys.
- Move buttons are labelled "Move earlier" and "Move later" (source order, which is visually reversed in `*-reverse` directions). Both are disabled, with the hint "Reordering is off while an item has an order value", when any item has `order ≠ 0`.
- Switching basis unit from `auto` to `px`/`%` while `value === 0` sets value to `100`, so the item doesn't collapse.
- The selected item is `items.find(i => i.id === selectedItemId)`. If that is undefined (for example after undo), the editor is hidden as if nothing were selected.

- [ ] **Step 1: Write failing tests** (`beforeEach`: reset the store and clear temporal):
  - Changing `flex-direction-select` to `column` → `useFlexStore.getState().direction === "column"`.
  - `flex-align-content-select` is disabled at `nowrap` and enabled after choosing `wrap`.
  - `flex-add-item-btn` → 4 items.
  - Select `Item 2`, type `2` into `flex-item-grow` → `items[1].grow === 2`.
  - Clearing `flex-item-grow` leaves the store at `0` (no `NaN`).
  - `flex-item-move-down` on `Item 1` → labels `["Item 2", "Item 1", "Item 3"]`. Then select the item now at index 0 (`Item 2`) → `flex-item-move-up` is disabled.
  - Setting any item's `order` to `1` → both move buttons are disabled and the hint is shown.
  - Switching `flex-item-basis-unit` from `auto` to `px` → `basis` equals `{value: 100, unit: "px"}`.
  - `addItem()`, select `Item 4`, then `undo()` → no editor fields are rendered and nothing throws.
  - `flex-item-remove` → 2 items and nothing selected.
  - All buttons are reachable by Tab and have accessible names (`getByRole("button", {name})`).
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** following the patterns of `Sidebar/*.tsx`. **Step 4: Run** → PASS. Report to admin.

---

### Task 7: Shell routing — ModeSwitch, Toolbar, PresetMenu, CodePanel (Wave 2)

**Files:** Create `src/components/Toolbar/ModeSwitch.tsx` · Modify `src/components/Toolbar/Toolbar.tsx`, `src/components/Toolbar/PresetMenu.tsx`, `src/components/CodePanel/CodePanel.tsx` · Test `tests/component/ModeSwitch.test.tsx`, `tests/component/FlexShell.test.tsx`

**Interfaces:** Consumes `useModeStore` (Task 1), `useFlexStore` (Task 2), `generateFlexCSS`/`generateFlexHTML` (Task 3), `explainFlexLayout` (Task 4). Produces `ModeSwitch` (no props), rendered in `Toolbar` right after the "CSS-Tools" title.

**Behaviour:**
- `ModeSwitch`: two buttons `mode-grid` and `mode-flex` with `aria-pressed`, inside a `role="group"` labelled "Editor mode".
- `Toolbar`: call `useStore` on **both** temporal stores unconditionally (hooks rule), then use the active mode's `canUndo`/`canRedo`/`undo`/`redo`/`reset`. Existing test ids are unchanged.
- `PresetMenu`: in flex mode, list `flex-navbar` "Navbar", `flex-centered` "Centered", `flex-card-wrap` "Card Wrap", `flex-sidebar` "Sidebar + Main" and `flex-equal-columns` "Equal Columns", calling `useFlexStore.loadPreset`. Grid mode is unchanged. Test ids stay `preset-${key}`.
- `CodePanel`: subscribe to both stores and pick the generators by mode. Tabs, copy button and test ids are unchanged.

- [ ] **Step 1: Write failing tests** (`beforeEach`: reset both stores and temporals, `useModeStore.getState().setMode("grid")`, `localStorage.clear()`):
  - ModeSwitch: clicking `mode-flex` → `mode === "flex"` and `mode-flex` has `aria-pressed="true"`.
  - FlexShell: in flex mode, `code-output` contains `display: flex;` and not `display: grid;`.
  - In flex mode, `presets-btn` → `preset-flex-navbar` exists and `preset-holy-grail` does not; clicking it → flex store has 3 items labelled `Logo`, `Links`, `Sign in`.
  - In flex mode, `undo-btn` is disabled until the flex store changes; `useFlexStore.addItem()` → enabled; clicking it → 3 items, and the grid store is untouched (`useGridStore.temporal.getState().pastStates.length === 0`).
  - In flex mode, `reset-btn` resets the flex store only (the grid item added beforehand remains).
  - In flex mode, `copy-btn` writes text starting with `.container {\n  display: flex;` (mock `navigator.clipboard.writeText`).
  - The Explain tab in flex mode shows `Items flow in a row, left to right.`
- [ ] **Step 2: Run** the new tests → FAIL. **Step 3: Implement.** **Step 4: Run** the new tests **and the existing** `tests/component/Toolbar.test.tsx`, `PresetMenu.test.tsx` and `CodePanel.test.tsx`, unmodified → PASS. Report to admin.

---

### Task 8: `FlexCanvas` with drag-to-reorder (Wave 2)

**Files:** Create `src/components/FlexCanvas/FlexCanvas.tsx`, `index.ts` (default export) · Test `tests/component/FlexCanvas.test.tsx`

**Interfaces:** Consumes `useFlexStore` (Task 2) and `findDropIndex` (Task 5). Produces a default-exported `FlexCanvas` with no props, taking the same `flex-1` slot as `Canvas`.

**Behaviour:**
- The container `flex-container` is a real flex box. Its inline style comes from the store: `display: flex`, `flexDirection`, `flexWrap`, `justifyContent`, `alignItems`, `alignContent`, and `gap` as `${row}px ${column}px`. It fills the canvas area with a dashed outline (`var(--color-canvas-grid)`) so the container edge is visible.
- Each item `flex-item` (with `data-index`) has inline `flex: "G S B"`, `order`, `alignSelf`, its colour, and padding for legibility. It is a `<button>` with an accessible name of its label. Click selects it; the selected item gets a visible ring.
- Drag: pointerdown on an item starts the drag, and pointermove calls `findDropIndex` with rects from `[data-testid="flex-item"]` and highlights the target. The target is **set to null whenever `findDropIndex` returns null**, so leaving the items cancels a drop. Pointerup calls `moveItem(from, target)` if the target is not null and differs from `from`. Escape or pointercancel aborts. Copy (don't import) the private `capturePointer`/`releasePointer` try/catch helpers from `Canvas.tsx:34-48`.
- Drag is disabled (no drag start, cursor default) while any item has `order ≠ 0`, matching Task 6.
- Empty state: no items → `flex-empty` message "No items yet — add one from the sidebar."

- [ ] **Step 1: Write failing tests:**
  - The container style matches the store: after `setContainer("direction", "column")`, `flex-container` has `style.flexDirection === "column"`.
  - Item style: after `updateItem(id, {grow: 1, basis: {value: 200, unit: "px"}})`, item 0 has `style.flex === "1 1 200px"`.
  - Clicking an item → `selectedItemId` is set.
  - Drag reorder: mock `getBoundingClientRect` on the three items (x 0–100, 100–200, 200–300; top 0, bottom 50). Fire `pointerDown`, then `pointerMove` at `clientX 250, clientY 25`, then `pointerUp`, all **on item 0** (the element that holds the handlers and pointer capture) → labels `["Item 2", "Item 3", "Item 1"]`.
  - Dropping on itself, or moving over item 2 and then out to `clientX 500` before `pointerUp` → order unchanged and `temporal.pastStates.length === 0` (after `temporal.clear()` once the click has selected the item).
  - With an item's `order` set to `1`, the same drag sequence leaves the order unchanged.
  - No items → `flex-empty` is visible.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement.** **Step 4: Run** → PASS. Report to admin.

---

### Task 9: App wiring and integration test (Admin, end of Wave 2)

**Files:** Modify `src/App.tsx` · Test: create `tests/component/FlexApp.integration.test.tsx`, `tests/component/AppErrorBoundary.test.tsx`

**Interfaces:** Consumes everything above. `App` renders `<Sidebar/><Canvas/>` when `mode === "grid"` and `<FlexSidebar/><FlexCanvas/>` when `mode === "flex"`; `Toolbar` and `CodePanel` are always rendered. `Canvas`, `FlexCanvas` and `CodePanel` are each wrapped in `<ErrorBoundary name="canvas">` / `name="canvas"` / `name="code panel"`.

- [ ] **Step 1: Write the failing integration test** (`render(<App/>)`, UI only). In a **separate file**, `tests/component/AppErrorBoundary.test.tsx` (because `vi.mock` applies to the whole file), mock `../../src/lib/flexCssGenerator` to throw → in flex mode `error-fallback` shows `Something went wrong in the code panel.`, while `flex-container` is still rendered. Its `beforeEach`, wrapped in `act`, runs `localStorage.clear()`, `useModeStore.getState().setMode("grid")`, resets both stores and clears both temporal stores.
  - Click `mode-flex` → `flex-container` is present and `grid-container` is absent.
  - Change direction to `column` and add an item → `flex-container` has `flexDirection "column"`, 4 `flex-item`s, and `code-output` contains `flex-direction: column;` and `.item-4`.
  - Switch to `mode-grid` and back → the flex layout is still `column` with 4 items, and the grid canvas shows its unchanged default.
- [ ] **Step 2: Run** → FAIL. **Step 3: Implement** the `App.tsx` switch. **Step 4: Run** `npm test`, `npm run typecheck` and `npm run lint` → all PASS. Then run the Wave 2 gate, including the visual check.

---

### Task 10: E2E, docs, visual check, design review (Admin, Wave 3)

**Files:** Create `tests/e2e/flexbox.spec.ts` · Modify `CLAUDE.md`

- [ ] **Step 1: Write the E2E test** `tests/e2e/flexbox.spec.ts`: switch to Flex, load the "Card Wrap" preset, and check that `code-output` contains `flex-wrap: wrap;` and that 6 `flex-item`s are visible. Reload the page and check that Flex mode is still active and the Card Wrap layout is still there (6 items). Switch to Grid, add a column, reload, and check that the grid has 4 columns. Drag item 1 onto item 3 using `page.mouse` and check the first `flex-item` text is now `Card 2`.
- [ ] **Step 2: Ask Ben to start `npm run dev`.** Confirm `curl -sf http://localhost:5173 >/dev/null` succeeds, because otherwise Playwright's `webServer` would start its own server. Then run `npm run test:e2e` → all PASS (old and new).
- [ ] **Step 3: Update `CLAUDE.md`** (approved by Ben). Also change its title and product name from GridCraft to CSS-Tools, and: "What this is" mentions Grid and Flex modes; add the new files to Architecture; add a "Flex data model" block (copy of the `FlexState`/`FlexItem` types); add a "Flex CSS output format" example; and extend the E2E list.
- [ ] **Step 4: Visual check and `/design-review`.** Fix blockers, re-run the gate, show `git diff --stat`, and commit on Ben's approval.

---

## Decisions (confirmed by Ben on 2026-12-23 unless marked open)

1. **Name:** the app is renamed **CSS-Tools** (Task 1b).
2. **Flex starting state:** 3 items.
3. **Saving:** the selected mode and both layouts are saved in `localStorage` and restored on reload (Tasks 1, 2, 2b; checked in the Task 10 E2E). Undo history is not saved. Reset also resets the saved layout.
4. **Docs:** `CLAUDE.md` is updated at the end (Task 10).
5. **Commits:** frequent, small, one per task or smaller, with explanatory bullets. The plan file is not committed.
6. **Grid undo bug:** left as is (selecting a grid item adds an undo step, `gridStore.ts:654-668`).
7. **Canvas vs pasted output:** the canvas container fills the editor area; the exported CSS sets no container size (same as Grid).
8. **Out of scope for v1:** dragging to resize basis, `margin: auto` tricks, `flex-flow` output, nested flex containers.
9. **Visual check sizes:** 1440px and 1024px (desktop-only app; replaces the rule's 375px for this project).
10. **ErrorBoundary:** added (Task 5b) and wrapped around both canvases and the code panel (Task 9).
11. **Design tokens:** follow the existing code (CSS variables, a few Tailwind arbitrary sizes).
12. **Existing config gaps (not fixed):** `tsconfig.app.json` lacks `"strict": true` and doesn't type-check `tests/`.
