# Nested Layouts (Drill-In) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Any item in a page's top-level container can hold its own grid or flex container (one level deep). You edit it by drilling in. The page canvas previews it live, with an Actual-size check, and the code panel exports the whole nested page.

**Architecture:** One generic page-store module (`createPageStore`) holds a tree of containers. Each container is `kind: "grid" | "flex"`, and its items may carry an `inner` container. It is instantiated once per page (grid page, flex page) to give the spec's two independent undo histories, and `modeStore` picks the active one. All layout logic moves out of the old stores into pure functions over a `Container` (`containerOps`, `presets`, `tree`, `layoutPersistence`). The store applies them to the *active container*: the root, or the entered item's `inner`. The grid and flex components read the active container through small editor hooks instead of `useGridStore` / `useFlexStore`. Undo steps record the level they changed (`editLevel`), so undo and redo can move the view there.

**Tech Stack:** React 19, TypeScript strict, zustand 5 + zundo 2 (persist inside temporal, as today), Tailwind 3 for chrome, Vitest + RTL, Playwright. No new dependencies.

**Spec:** `docs/superpowers/specs/2026-12-23-nested-layouts-design.md` (approved by Ben 2026-12-23). Read it with this plan.

## Global Constraints

- CSS output is valid, copy-pasteable plain CSS. No Tailwind classes or framework syntax in output.
- Canvases, nested previews and the Actual-size view are real `display: grid` / `display: flex` containers styled from the store. No absolute positioning to fake layout. The only absolutely positioned element is the container badge, which is out of flow.
- One source of truth: the active page store drives the canvas, sidebar and code panel.
- Pointer events only. No drag library. No new npm dependencies.
- Tailwind for app chrome, inline styles for canvases, `var(--color-*)` theme variables. No CSS-in-JS.
- Desktop only (min 1024px). No responsive breakpoints.
- Every control keyboard-accessible, with visible focus rings and labelled buttons.
- `MAX_NESTING_DEPTH = 1`: only root items may have `inner`. The store actions, the UI and the saved-data parser all enforce it.
- The legacy keys `css-tools-grid-layout` and `css-tools-flex-layout` are only ever read, never written or removed.
- TDD: show every new test failing before implementing. Expected values come from the spec, not from running the code.
- Never start a web server. E2E and the visual checks run only after Ben starts `npm run dev`.
- Branch `feat/nested-layouts`, created from `main` before Wave 1. Never push, never open a PR, never rewrite history (no amend, rebase, reset or force).
- **Commits (Ben's approval, 2026-12-23):** commit at every **Commit** step in the tasks, using the message given there. Each commit leaves `npm test`, `npm run typecheck` and `npm run lint` passing. Format: a summary line of 50 characters or fewer, a blank line, then bullets saying what changed and why. No `Co-Authored-By` line and no AI attribution. Never commit the plan or spec files.
- **The run is unattended** (see "Running the plan"). Ben's approval of this plan covers every change it lists, including the existing tests under "Existing tests that change" and the CLAUDE.md update in Task 10.

## Decisions this plan makes (beyond the spec)

These are builder calls the spec left open. Ben checks them when approving the plan.

1. **Two store instances from one module, and two storage keys.** The spec allows "one temporal store per page". Saving follows that: each page saves under its own key, `css-tools-grid-page` / `css-tools-flex-page`, not one shared key. Per-page fallback then falls out naturally.
2. **Root items validate all-or-nothing, as today.** A page whose root fails validation falls back to its legacy key, then the default. The spec said "bad items dropped one by one, as today", but today the whole layout is rejected; this keeps today's rule. An invalid `inner` drops only that `inner`.
3. **Reset inside an item** gives the same default container that "Make it a Grid / Flexbox" creates (a 3×3 empty grid, or the 3-item flex row), not a container with no items.
4. **Item actions are split by kind:** `updateGridItem` / `updateFlexItem` replace the two `updateItem`s. A grid-only action on a flex container is a no-op, and the reverse.
5. **Exiting an item selects it at page level**, so keyboard users land on what they left.
6. **"Remove inner layout" uses an inline two-step confirm** in the sidebar, not `window.confirm`.
7. **Escape to exit is ignored** while focus is in an `input`, `textarea`, `select` or `[contenteditable]`, or when another handler already called `preventDefault()`. `usePointerDrag`'s Escape listener moves to the capture phase and calls `preventDefault()`, and InfoTip and PresetMenu call `preventDefault()` on the Escape they handle.
8. **Id prefixes:** grid page `item-` / `track-`, flex page `flex-item-` / `flex-track-`. Ids are unique across a whole page, root and inner.

## Existing tests that change (needs Ben's approval with this plan)

The behaviour they check stays the same. Only how they reach the store changes, plus the `updateItem` rename. They are migrated in Task 6, using the helpers in `tests/fixtures/pages.ts`:

- Rewritten against `createPageStore` (same cases, new access path): `tests/unit/gridStore.test.ts` (+ its `__snapshots__` file), `tests/unit/flexStore.test.ts`, `tests/unit/undoHistory.test.ts`, `tests/unit/gridPersistence.test.ts`, `tests/unit/testInfra.test.ts`, `tests/unit/storeHelpers.test.ts` (drops the cases for the removed `makeHistoryActions` / `makeReplaceLayout`), `tests/setup.ts`.
- Setup and access lines only: `tests/component/{Canvas,CanvasDrag,CanvasLabels,CodePanel,ColorContrast,FlexCanvas,FlexShell,FlexSidebar,KeyboardAccess,PresetMenu,Sidebar,Toolbar}.test.tsx`.
- Unchanged: every other unit test, the App/ModeSwitch/ErrorBoundary component tests, and all E2E specs (none read storage keys).

## Review Focus

1. **Escape while typing in a sidebar field** (a NumberField draft, a label input) must not exit the item or lose the draft → test in Task 8.
2. **Double-click right after a drag** must not enter the item. A drag that moved the item, followed by the trailing click, is not a double-click to enter → test in Task 8.
3. **An item with an empty label** shows "Untitled item" in the breadcrumb, the badge, the Explain "Inside …" line and the sidebar header, never a blank → tests in Tasks 5 and 8.
4. **An empty inner container** (a grid with no tracks, a flex with no items) still produces valid CSS and HTML: the container declarations, no item rules, and an empty parent div. The page canvas doesn't collapse or crash → tests in Tasks 5 and 7.
5. **Actual size for an item rendered at 0×0** (e.g. its track shrunk to `0px`) shows `Header — 0 × 0px` and renders without errors → test in Task 9.

## Running the plan

Ben chose subagent-driven execution in **8 waves**, run start to finish without stopping for his approval.

| Wave | Tasks | Parallel |
|---|---|---|
| 1 | Task 1 | — |
| 2 | Task 2 · Task 3 · Task 5 · Task 7a | 4 at once |
| 3 | Task 4 | — |
| 4 | Task 6 | — |
| 5 | Task 7b | — |
| 6 | Task 8 | — |
| 7 | Task 9 · Task 10 Step 1 (draft E2E only) | 2 at once |
| 8 | Task 10 Steps 2–7 | — |

**Per task:** an implementer subagent follows the task's steps, including its commits. Then a fresh reviewer subagent checks the commits against this plan and the spec. The implementer fixes what the reviewer finds and commits the fixes (`Fix review findings in <task>`), until the reviewer passes it.

**Parallel waves:** each task in a wave runs in its own git worktree on a branch `wave<N>/task<M>`, made from the current tip of `feat/nested-layouts`. The tasks in a wave touch disjoint files. When every task in the wave has passed review, the controller cherry-picks each branch's commits onto `feat/nested-layouts` in task-number order, so history stays linear, then deletes the worktrees and branches. A cherry-pick conflict means the file split was wrong: resolve it to keep both tasks' intent and commit the resolution as `Merge wave <N> tasks`.

**Wave gate (automatic, no human):** after each wave, run `npm test && npm run typecheck && npm run lint && npm run build` on `feat/nested-layouts`. If it fails, use superpowers:systematic-debugging, fix it, and commit as `Fix wave <N> integration`, before the next wave starts.

**Dev server:** the visual checks, `/design-review` and E2E need Ben's dev server. Before any of those steps, run `curl -sf http://localhost:5173 >/dev/null`. If that fails, **skip the step and note it for the final report. Never run Playwright then**: its config would start a server itself, which Ben's rules forbid.

**Judgement calls:** when the plan or spec leaves something open, make the call that best fits the spec, say so in the commit bullets, and list it in the final report.

**The only reasons to stop and ask Ben:** the work would need a new dependency; a change to `package.json`, a lockfile, or a `vite`, `tsconfig`, `playwright` or `oxlint` config; a change to an existing test not listed under "Existing tests that change"; a test or check still failing after three systematic-debugging attempts; or anything that needs a push or a history rewrite. In those cases, commit what is green, stop, and report.

**Final report (end of Wave 8):** the commits (`git log --oneline main..feat/nested-layouts`), test counts, which checks were skipped and why, every judgement call, the design review and code review results, and anything out of scope. Then hand over to superpowers:finishing-a-development-branch, which asks Ben what to do with the branch.

---

### Task 1: Layout types, id source and tree helpers

**Files:**
- Create: `src/types/layout.ts`
- Modify: `src/lib/idCounter.ts` (add `createIdSource`)
- Create: `src/lib/tree.ts`
- Test: `tests/unit/tree.test.ts`, `tests/unit/idCounter.test.ts` (new cases only)

**Interfaces:**
- Produces (`src/types/layout.ts`):
  ```ts
  export type ContainerKind = "grid" | "flex";
  export type GridSettings = Omit<GridState, "items" | "selectedItemId">;
  export type FlexSettings = Omit<FlexState, "items" | "selectedItemId">;
  export interface GridItemNode extends GridItem { inner?: Container }
  export interface FlexItemNode extends FlexItem { inner?: Container }
  export type GridContainer = { kind: "grid" } & GridSettings & { items: GridItemNode[] };
  export type FlexContainer = { kind: "flex" } & FlexSettings & { items: FlexItemNode[] };
  export type Container = GridContainer | FlexContainer;
  export type ItemNode = GridItemNode | FlexItemNode;
  /** null = the page root; otherwise the id of the root item whose `inner` is meant. */
  export type Level = string | null;
  export const MAX_NESTING_DEPTH = 1;
  ```
- Produces (`src/lib/idCounter.ts`):
  `export interface IdSource { item(): string; track(): string }`
  `export function createIdSource(prefix: { item: string; track: string }): IdSource & { seed(ids: readonly string[]): void }`. `seed` moves both counters past the highest matching ids, using `maxIdNumber`.
- Produces (`src/lib/tree.ts`):
  - `findRootItem(root: Container, id: string): ItemNode | undefined`
  - `canHaveInner(root: Container, itemId: string): boolean`: true only for a root item. This is the depth rule.
  - `activeContainer(root: Container, level: Level): Container | null`: root for `null`; the item's `inner` for an id; `null` if that item has no `inner` or doesn't exist.
  - `updateContainerAt(root: Container, level: Level, fn: (c: Container) => Container): Container`. It returns `root` itself when `fn` returns its input or the level has no container.
  - `setInner(root: Container, itemId: string, inner: Container | undefined): Container`. It returns `root` unchanged for a non-root item.
  - `collectIds(root: Container): string[]`: every item id and track id, root and inner.
  - `innerContainers(root: Container): { index: number; item: ItemNode; inner: Container }[]`, where `index` is the item's 0-based position in `root.items`.

- [ ] **Step 1: Write the failing tests**

`tests/unit/tree.test.ts`, using a grid root with items `a` (with an inner flex holding `a1`, `a2`) and `b` (plain):
```ts
it("activeContainer returns the root for null and the inner for an item id", ...)
  expect(activeContainer(root, null)).toBe(root);
  expect(activeContainer(root, "a")).toBe(root.items[0].inner);
  expect(activeContainer(root, "b")).toBeNull();
  expect(activeContainer(root, "missing")).toBeNull();
it("updateContainerAt returns the same root when nothing changes", ...)
  expect(updateContainerAt(root, "a", (c) => c)).toBe(root);
it("updateContainerAt replaces only the targeted inner container", ...)
  // result.items[1] is the same object as root.items[1]; result.items[0].inner has the change
it("canHaveInner is false for inner items and unknown ids", ...)
  expect(canHaveInner(root, "a")).toBe(true);
  expect(canHaveInner(root, "a1")).toBe(false);
  expect(canHaveInner(root, "nope")).toBe(false);
it("setInner refuses to nest below one level", ...)
  expect(setInner(root, "a1", someFlex)).toBe(root);
it("collectIds lists root and inner item and track ids", ...)
  expect(collectIds(root).sort()).toEqual([...trackIds, "a", "a1", "a2", "b"].sort());
it("innerContainers reports each root item's inner with its index", ...)
  expect(innerContainers(root).map((e) => [e.index, e.item.id])).toEqual([[0, "a"]]);
```
`tests/unit/idCounter.test.ts`, adding:
```ts
it("createIdSource seeds past restored ids for both counters", ...)
  const ids = createIdSource({ item: "item-", track: "track-" });
  ids.seed(["item-4", "track-9", "flex-item-20"]);
  expect(ids.item()).toBe("item-5");
  expect(ids.track()).toBe("track-10");
```

- [ ] **Step 2: Run them and see them fail**

Run: `npx vitest run tests/unit/tree.test.ts tests/unit/idCounter.test.ts`
Expected: FAIL, with modules or exports not found.

- [ ] **Step 3: Implement `src/types/layout.ts`, `createIdSource` and `src/lib/tree.ts`** with the signatures above. Use `Array.prototype.with` for structural sharing, as `gridStore.updateById` does.

- [ ] **Step 4: Run the tests and see them pass**

Run: `npx vitest run tests/unit/tree.test.ts tests/unit/idCounter.test.ts`, then `npm run typecheck`
Expected: PASS, with no type errors.

- [ ] **Step 5: Commit**
```bash
git add src/types/layout.ts src/lib/idCounter.ts src/lib/tree.ts tests/unit/tree.test.ts tests/unit/idCounter.test.ts
git commit -m "Add layout tree types and helpers" -m "- Container/ItemNode types and MAX_NESTING_DEPTH for one-level nesting
- createIdSource: page-wide item and track ids, re-seedable after reload
- tree helpers to find, update and nest containers by level"
```

---

### Task 2: Pure container operations and presets

Move the layout logic out of `gridStore.ts` / `flexStore.ts` into pure functions over a `Container`. The old stores stay untouched until Task 6, so the logic is duplicated briefly. Each operation returns **its input object unchanged when nothing changes**. zundo's shallow `equality` depends on that to skip no-op undo steps.

**Files:**
- Create: `src/lib/containerOps.ts`
- Create: `src/lib/presets.ts`
- Test: `tests/unit/containerOps.test.ts`, `tests/unit/presets.test.ts`

**Interfaces:**
- Consumes: Task 1 types and `IdSource`.
- Produces (`src/lib/containerOps.ts`). The behaviour of each is today's store action of the same name, moved as is, including `toLineSpan`, `toLine`, `toSize`, flex `applyUpdate`, `toOrder`, `AREA_NAME`, `updateById` and `keepIfSame`:
  - Both kinds: `setGap(c: Container, gap: Partial<{row:number;column:number}>): Container`, `addItem(c: Container, ids: IdSource): Container`, `removeItem(c: Container, id: string): Container`
  - Grid only (they return `c` unchanged for a flex container): `addTrack(c, type: TrackType, ids: IdSource, track?: Partial<TrackDefinition>)`, `removeTrack(c, type, id)`, `updateTrack(c, type, id, update)`, `updateGridItem(c, id, update: Partial<Omit<GridItem,"id">>)`, `setAlignment(c, property, value)`, `setGridTemplateAreas(c, areas)`, `updateAreaName(c, row, col, name)`
  - Flex only (they return `c` unchanged for a grid container): `setFlexProperty<K extends FlexContainerProperty>(c, property: K, value: FlexState[K])`, `updateFlexItem(c, id, update: Partial<Omit<FlexItem,"id">>)`, `moveItem(c, from: number, to: number)`
  - Updates never touch an item's `inner`: `update` types exclude it, and spreads keep it.
- Produces (`src/lib/presets.ts`):
  - `initialGridContainer(ids: IdSource): GridContainer`: today's grid initial state (3×3 `1fr`, gap 8/8, all alignments `stretch`, no items, areas `null`)
  - `initialFlexContainer(ids: IdSource): FlexContainer`: today's flex initial state (row, nowrap, flex-start, stretch, stretch, gap 8/8, items "Item 1"–"Item 3")
  - `initialContainer(kind: ContainerKind, ids: IdSource): Container`
  - `gridPreset(key: PresetKey, ids: IdSource): GridContainer` / `flexPreset(key: FlexPresetKey, ids: IdSource): FlexContainer`: today's `PRESETS` tables, moved as is
  - `export type AnyPresetKey = PresetKey | FlexPresetKey; export function presetContainer(key: AnyPresetKey, ids: IdSource): Container`
  - `export const GRID_PRESET_OPTIONS` / `FLEX_PRESET_OPTIONS: { key; label }[]`, moved from `PresetMenu.tsx`, same labels

- [ ] **Step 1: Write the failing tests.** In `tests/unit/containerOps.test.ts`, port the action cases from `tests/unit/gridStore.test.ts` and `tests/unit/flexStore.test.ts`: same inputs, same expected values, called on containers built with `tests/fixtures/grid.ts` / `flex.ts` plus `kind`. Add:
```ts
it("returns the same object for a no-op", ...)
  expect(setGap(grid, { row: grid.gap.row })).toBe(grid);
  expect(moveItem(flex, 1, 1)).toBe(flex);
  expect(updateGridItem(grid, "missing", { label: "x" })).toBe(grid);
it("ignores grid-only operations on a flex container and vice versa", ...)
  expect(addTrack(flex, "columns", ids)).toBe(flex);
  expect(moveItem(grid, 0, 1)).toBe(grid);
it("keeps an item's inner container through updates", ...)
  const next = updateGridItem(gridWithInner, "a", { label: "Header" });
  expect(next.items[0].inner).toBe(gridWithInner.items[0].inner);
```
In `tests/unit/presets.test.ts`: every grid preset key yields `kind: "grid"` and every flex key `kind: "flex"`. `flexPreset("flex-navbar")` has `justifyContent: "space-between"`, `alignItems: "center"` and labels `["Logo","Links","Sign in"]`. Ids come from the given `IdSource`.

- [ ] **Step 2: Run them and see them fail.** Run: `npx vitest run tests/unit/containerOps.test.ts tests/unit/presets.test.ts`. Expected: FAIL, modules not found.

- [ ] **Step 3: Implement `src/lib/containerOps.ts` and `src/lib/presets.ts`** by moving the store logic. `PresetMenu.tsx` imports the option arrays from `presets.ts`; that's the only change to an existing source file in this task.

- [ ] **Step 4: Run them and see them pass.** Run: `npx vitest run tests/unit/containerOps.test.ts tests/unit/presets.test.ts && npm run typecheck`. Expected: PASS.

- [ ] **Step 5: Commit**: `Move layout logic into pure container ops`, with bullets: which store actions now exist as pure functions on a Container; presets and preset menu options moved to presets.ts; no-op operations return their input so they record no undo step. The old stores are unchanged until Task 6.

---

### Task 3: Saved-data parsing, migration and per-page fallback

**Files:**
- Create: `src/lib/layoutPersistence.ts` (moves `repairLayout`, `isGridLayout`, `repairNumbers`, `isFlexLayout` and their helpers here from the stores)
- Test: `tests/unit/layoutPersistence.test.ts`

**Interfaces:**
- Consumes: Task 1 types, `collectIds`, `MAX_NESTING_DEPTH`, plus `validate.ts`.
- Produces:
  - `parseContainer(value: unknown, kind: ContainerKind, depth?: number): Container | null`. Repair, then validate the container fields and items **all-or-nothing** (today's rule; decision 2). Then each item's `inner`: if `depth >= MAX_NESTING_DEPTH`, drop it. Otherwise parse it with its own `kind` at `depth + 1`. If it's invalid, has an unknown `kind`, or any of its ids collide with ids elsewhere in the page, drop only the `inner`.
  - `parseLegacyLayout(raw: string | null, kind: ContainerKind): Container | null`. `raw` is the zustand JSON (`{"state": {...}, "version": 1}`) from a legacy key. It reads `state`, adds `kind`, then calls `parseContainer` at depth 0. Bad JSON gives `null`.
  - `loadPage(kind: ContainerKind, persisted: unknown, legacyRaw: string | null, makeDefault: () => Container): Container`. Fallback order: (1) `parseContainer(persisted?.root, kind)`, (2) `parseLegacyLayout(legacyRaw, kind)`, (3) `makeDefault()`.
  - The persisted shape is `{ root: Container }`.

- [ ] **Step 1: Write the failing tests**
```ts
it("loads a valid saved page with an inner container", ...)        // root + inner kept, deep-equal to input
it("drops an inner container nested deeper than one level", ...)   // inner.items[0].inner removed, rest kept
it("drops an invalid inner but keeps its item", ...)              // item "a" kept, a.inner undefined
it("drops an inner whose ids collide with root ids", ...)
it("drops an inner with an unknown kind", ...)                     // kind: "table"
it("falls back to the legacy key when the saved page is unreadable", ...)
  expect(loadPage("grid", { root: "garbage" }, legacyGridJSON, def)).toEqual({ kind: "grid", ...legacyState });
it("falls back to the default when both are unreadable", ...)
  expect(loadPage("flex", undefined, "{not json", def)).toBe(defaultContainer);
it("converts a legacy layout with no inner containers", ...)       // all items have no `inner` key
it("repairs out-of-range numbers inside inner containers", ...)    // inner gap -4 → 0; flex grow NaN (null) → 0
it("rejects a root whose kind does not match the page", ...)       // flex root offered to the grid page → fallback
```
Port the repair and validation cases from `tests/unit/gridPersistence.test.ts` and `flexStore.test.ts` that cover the moved helpers. Their expected values stay the same.

- [ ] **Step 2: Run them and see them fail.** Run: `npx vitest run tests/unit/layoutPersistence.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement `src/lib/layoutPersistence.ts`.**
- [ ] **Step 4: Run them and see them pass.** Same command, plus `npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit**: `Add saved-page parsing and legacy migration`, with bullets: repair/validate helpers moved from the stores; inner containers validated, with only a bad inner dropped; per-page fallback from new key to legacy key to default; legacy keys only read.

---

### Task 4: The page store and editor hooks

**Files:**
- Create: `src/store/pageStore.ts` (`createPageStore`)
- Create: `src/store/pages.ts` (the two instances and their keys)
- Create: `src/store/editor.ts` (hooks)
- Modify: `src/store/storeHelpers.ts`. Keep `temporalOptions`, `saveLayout`, `finishInit` and `HISTORY_LIMIT`. Delete `makeHistoryActions` / `makeReplaceLayout` in Task 6, once their last users are gone.
- Test: `tests/unit/pageStore.test.ts`, `tests/unit/editorHooks.test.tsx`

**Interfaces:**
- Consumes: Tasks 1–3.
- Produces (`src/store/pageStore.ts`):
  ```ts
  export interface PageState {
    root: Container;
    /** Level of the most recent layout change. Undoable (part of history), never saved. */
    editLevel: Level;
    /** Container being edited; null = page level. Not undoable, not saved. */
    editingItemId: Level;
    selectedItemId: string | null;   // not undoable, not saved
  }
  export interface PageActions {
    // Both kinds — act on the active container
    setGap; addItem(): void; removeItem(id: string): void; selectItem(id: string | null): void;
    // Grid only — no-op unless the active container is a grid
    addTrack; removeTrack; addColumn; removeColumn; addRow; removeRow; updateTrack;
    updateGridItem; setAlignment; setGridTemplateAreas; updateAreaName;
    // Flex only
    setContainer<K extends FlexContainerProperty>(property: K, value: FlexState[K]): void;
    updateFlexItem; moveItem(from: number, to: number): void;
    // Level-aware
    reset(): void; loadPreset(key: AnyPresetKey): void;
    // Nesting
    enterItem(id: string): void; exitItem(): void;
    makeContainer(itemId: string, kind: ContainerKind): void; removeContainer(itemId: string): void;
    // History
    undo(): void; redo(): void; breakUndoGroup(): void;
  }
  export type PageStore = PageState & PageActions;
  export interface PageStoreConfig {
    kind: ContainerKind; storageKey: string; legacyKey: string;
    idPrefix: { item: string; track: string };
  }
  /** The bound store: a zustand hook with getState/setState plus zundo's `.temporal`. */
  export type PageStoreApi = UseBoundStore<StoreApi<PageStore>> & { temporal: StoreApi<TemporalState<Pick<PageState, "root" | "editLevel">>> };
  export function createPageStore(config: PageStoreConfig): PageStoreApi;
  ```
  Parameter types for the grid- and flex-only actions are the same as the matching `containerOps` functions, minus `c` and `ids`.
- Produces (`src/store/pages.ts`): `useGridPage` (`kind "grid"`, key `css-tools-grid-page`, legacy `css-tools-grid-layout`, prefixes `item-` / `track-`) and `useFlexPage` (`kind "flex"`, `css-tools-flex-page`, `css-tools-flex-layout`, `flex-item-` / `flex-track-`). Also `pageStoreFor(mode: EditorMode): PageStoreApi`.
- Produces (`src/store/editor.ts`):
  - `useActivePageStore(): PageStoreApi`, picked from `useModeStore`
  - `useEditor<T>(selector: (s: PageStore) => T): T`
  - `useActiveContainer(): Container | null`
  - `useGridContainer<T>(select: (c: GridContainer) => T): T` / `useFlexContainer<T>(select: (c: FlexContainer) => T): T`. These throw if the active container is not that kind; components only mount when it matches.
  - `useRoot(): Container`

**Store rules** (each is a test below):
- Every layout action applies its `containerOps` function through `updateContainerAt(root, editingItemId, …)`. If `root` is unchanged, `set` nothing.
- On a real change, set `editLevel` to the current `editingItemId` in the same `set`. If that differs from the previous change's level, call `undoGrouping.breakGroup()` first, so an undo group never spans two levels.
- zundo `partialize` picks `{ root, editLevel }`. `persist` `partialize` saves `{ root }` only. `persist` `merge` calls `loadPage(kind, persisted, localStorage.getItem(legacyKey), () => initialContainer(kind, ids))`, then `ids.seed(collectIds(root))`. `persist` doesn't call `merge` when the key is missing, so also run `loadPage` once when building the initial state, if `storageKey` is absent. Keep the `version: 1` / pass-through `migrate` comment pattern.
- `makeContainer(itemId, kind)`: only at page level, only when `canHaveInner` holds and the item has no `inner`. It sets `inner = initialContainer(kind, ids)` and records `editLevel = null`. If the user is inside that item, `editingItemId` stays put (the empty state turns into the editor).
- `removeContainer(itemId)`: drops `inner`, with `editLevel = null`. If `editingItemId === itemId`, it stays: the view shows the empty state.
- `enterItem(id)`: only if `canHaveInner(root, id)`. Sets `editingItemId = id`, `selectedItemId = null`. `exitItem()`: sets `editingItemId = null`, `selectedItemId =` the exited id (decision 5). Neither is an undo step.
- `reset()` / `loadPreset(key)`: replace the active container. At page level that's the whole root, inner containers included. Drilled in, it's only that item's `inner`. Reset gives `initialContainer` of the active kind. A preset whose kind doesn't match the active container is ignored. Both are always their own undo step (`breakGroup` before and after). If the result equals the current container apart from ids (`sameIgnoringIds`), only the selection is cleared. This matches today's `makeReplaceLayout`.
- `undo()`: `level = get().editLevel`, `temporal.undo()`, `breakGroup()`, then `moveViewTo(level)` and `saveLayout(store)`. `redo()`: `temporal.redo()`, `breakGroup()`, then `moveViewTo(get().editLevel)` and `saveLayout`. `moveViewTo(level)`: if `level` is an id whose item still exists and has `inner`, set `editingItemId = level`; otherwise `null`. Keep `selectedItemId` only if that item is in the new active container, otherwise clear it. Turning the Actual-size view off is UI state; it resets when `editingItemId` changes (Task 9).
- `removeItem` of the selected item clears the selection, as today.
- After building the store: `finishInit` (clear history, break group).

- [ ] **Step 1: Write the failing tests** in `tests/unit/pageStore.test.ts`. Use a fresh `createPageStore` per test with a unique `storageKey`, and clear `localStorage` in `beforeEach`.
```ts
it("edits the root at page level and the inner container when drilled in", ...)
  s.makeContainer(headerId, "flex"); s.enterItem(headerId); s.addItem();
  expect(innerOf(headerId).items).toHaveLength(4);   // flex default has 3
  expect(root().items).toHaveLength(rootCountBefore);
it("refuses makeContainer and enterItem for inner items (depth rule)", ...)
  s.enterItem(headerId); s.makeContainer(innerItemId, "grid");
  expect(findInner(innerItemId)).toBeUndefined();
  s.exitItem(); s.enterItem(innerItemId);
  expect(s.editingItemId).toBeNull();
it("records no undo step for no-op actions, selection, enter and exit", ...)
  // pastStates length unchanged after setGap(same), selectItem, enterItem, exitItem
it("deleting an item with an inner container is undone in one step", ...)
  s.removeItem(headerId); s.undo();
  expect(findRootItem(root(), headerId)?.inner?.kind).toBe("flex");
it("undo of a page-level change while drilled in returns to page level", ...)
  s.updateGridItem(headerId, { gridRowEnd: 3 }); s.breakUndoGroup();
  s.enterItem(headerId); s.undo();
  expect(s.editingItemId).toBeNull();
it("undo of an inner change while at page level enters that item", ...)
  s.enterItem(headerId); s.setGap({ row: 20 }); s.exitItem(); s.undo();
  expect(s.editingItemId).toBe(headerId);
it("redo moves to the level of the redone change", ...)
it("undo that removes the entered item's container returns to page level", ...)
  s.makeContainer(headerId, "grid"); s.breakUndoGroup(); s.enterItem(headerId); s.undo();
  expect(s.editingItemId).toBeNull();
it("keeps the selection only if the item exists at the new level", ...)
it("never groups changes from two levels into one undo step", ...)
  // two quick changes (<500ms, fake timers), one at page level and one inner → two undo steps
it("loadPreset inside an item replaces only the inner container", ...)
  s.enterItem(headerId); s.loadPreset("flex-navbar");
  expect(innerOf(headerId).justifyContent).toBe("space-between");
  expect(root().items.length).toBe(rootCountBefore);
it("loadPreset ignores a preset of the other kind", ...)
it("reset at page level clears inner containers; inside it restores the default of that kind", ...)
it("saves { root } only and restores inner containers on reload", ...)
  // second store with the same storageKey sees the inner; JSON has no editLevel/editingItemId/selectedItemId
it("migrates the legacy key when the new key is missing and leaves the legacy key untouched", ...)
  localStorage.setItem(legacyKey, legacyJSON); const s2 = createPageStore(cfg);
  expect(s2.getState().root.items.map((i) => i.label)).toEqual(legacyLabels);
  expect(localStorage.getItem(legacyKey)).toBe(legacyJSON);
it("re-seeds ids past restored root and inner ids", ...)
  // restored ids item-7 (root) and item-9 (inner) → next addItem id is item-10
it("two page stores have independent undo histories", ...)
  // change grid page, change flex page, undo on grid page → flex page unchanged
```
In `tests/unit/editorHooks.test.tsx`: `useEditor` follows the mode switch (`renderHook`, switch `useModeStore` → the selected value comes from the other page). `useActiveContainer` returns `null` when editing an item without `inner`. `useGridContainer` throws when the active container is flex.

- [ ] **Step 2: Run them and see them fail.** Run: `npx vitest run tests/unit/pageStore.test.ts tests/unit/editorHooks.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement `pageStore.ts`, `pages.ts` and `editor.ts`** following the rules above.
- [ ] **Step 4: Run them and see them pass.** Same command, plus `npm run typecheck`. Expected: PASS. The old stores and their tests are untouched and still pass.
- [ ] **Step 5: Commit**: `Add per-page tree store and editor hooks`, with bullets: createPageStore with grid and flex instances; actions apply to the active container; undo/redo move the view to the changed level; saves { root } per page with legacy migration; editor hooks follow the mode switch. Not wired into the UI yet.

---

### Task 5: Nested CSS, HTML and Explain output

**Files:**
- Modify: `src/lib/cssGenerator.ts`, `src/lib/flexCssGenerator.ts`, `src/lib/htmlGenerator.ts`
- Create: `src/lib/pageOutput.ts`
- Modify: `src/lib/explainLayout.ts` / `src/lib/explainFlexLayout.ts` (export the container-level parts only if needed)
- Test: `tests/unit/pageOutput.test.ts`

**Interfaces:**
- Consumes: Task 1 types, `innerContainers`.
- Produces:
  - In `cssGenerator.ts`: `gridContainerDeclarations(c: Omit<GridContainer,"kind"|"items">): string[]` and `gridItemDeclarations(item: GridItem): string[]` (indented `  prop: value;` lines). `generateCSS(state)` keeps its signature and output and is built from them. The same goes for `flexContainerDeclarations` / `flexItemDeclarations` in `flexCssGenerator.ts`, with `generateFlexCSS` unchanged.
  - In `pageOutput.ts`:
    - `generatePageCSS(root: Container): string`. `.container { root container decls }`. Then, per root item N in order: `.item-N { item decls (by root kind) + (inner ? inner container decls (by inner kind) : []) }`, immediately followed by `.item-N-M { inner item decls (by inner kind) }` for each inner item M. Blank lines between rules, as today.
    - `generatePageHTML(root: Container): string`. Nested divs, 2-space indent per level, labels escaped. An item with `inner` holds its children instead of its label: `<div class="item-1">` … `</div>`. An item with an empty `inner` is `<div class="item-1"></div>`.
    - `explainPage(root: Container): string[]`. Today's sentences for the root, then for each inner container: `Inside ${label || "Untitled item"}:` followed by that container's sentences.
    - `itemDisplayLabel(label: string): string`, returning `label` or `"Untitled item"`. It's shared with the UI in Task 8.

- [ ] **Step 1: Write the failing tests**
```ts
it("matches today's output for a page with no inner containers", ...)
  expect(generatePageCSS({ kind: "grid", ...gridState })).toBe(generateCSS(gridState));
  expect(generatePageHTML({ kind: "flex", ...flexState })).toBe(generateFlexHTML(flexState));
it("puts placement and container properties in one rule for a container item", ...)
  // grid root, item 1 placed 1/3 1/2 with inner flex (justifyContent space-between, gap 8):
  expect(css).toContain(".item-1 {\n  grid-column: 1 / 3;\n  grid-row: 1 / 2;\n  display: flex;\n  flex-direction: row;\n  flex-wrap: nowrap;\n  gap: 8px;\n  justify-content: space-between;\n}");
  expect(css).toContain(".item-1-1 {\n  flex: 0 1 auto;\n}");
it("writes a grid inside a flex item", ...)
  // flex root, item 2 has inner grid "1fr 1fr" columns → ".item-2 {\n  flex: 0 1 auto;\n  display: grid;\n  grid-template-columns: 1fr 1fr;"…
it("nests the HTML with the inner items in place of the label", ...)
  expect(html).toBe('<div class="container">\n  <div class="item-1">\n    <div class="item-1-1">Logo</div>\n    <div class="item-1-2">Nav</div>\n  </div>\n  <div class="item-2">Main</div>\n</div>');
it("writes valid output for an empty inner container", ...)   // Review Focus 4
  // inner flex with no items: ".item-1 {...display: flex;...}" present, no ".item-1-1", HTML '<div class="item-1"></div>'
it("escapes inner labels", ...)                                // label "<b>" → "&lt;b&gt;"
it("explains each inner container after the page", ...)
  expect(explainPage(root)).toContain("Inside Header:");
it("uses 'Untitled item' for an empty label in Explain", ...)  // Review Focus 3
```

- [ ] **Step 2: Run them and see them fail.** Run: `npx vitest run tests/unit/pageOutput.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement.** Refactor the generators into declaration builders, then add `pageOutput.ts`.
- [ ] **Step 4: Run them and see them pass.** Run: `npx vitest run tests/unit && npm run typecheck`. Expected: PASS, and every existing generator test unchanged and passing.
- [ ] **Step 5: Commit**: `Add nested page CSS, HTML and Explain`, with bullets: declaration builders split out of the generators (output unchanged); generatePageCSS/HTML/explainPage for nested pages; container items combine placement and container rules; empty labels show as "Untitled item".

---

### Task 6: Switch the app to the page stores, and remove the old stores

There's no new UI in this task. The app looks and behaves exactly as before, but runs on the page stores. This is the task where the existing tests are migrated (listed above).

**Files:**
- Modify: `src/components/Canvas/{Canvas,ResizeHandles,TrackLabels}.tsx`, `src/components/Sidebar/{AlignmentControls,GapControls,ItemList,TrackList}.tsx`, `src/components/FlexCanvas/FlexCanvas.tsx`, `src/components/FlexSidebar/{FlexContainerControls,FlexItemList,ItemEditor}.tsx`, `src/components/Toolbar/{Toolbar,PresetMenu}.tsx`, `src/components/CodePanel/CodePanel.tsx`, `src/App.tsx`
- Delete: `src/store/gridStore.ts`, `src/store/flexStore.ts`. Remove `GridActions` / `GridStore` from `src/types/grid.ts` and `FlexActions` / `FlexStore` from `src/types/flex.ts`. Remove `makeHistoryActions` / `makeReplaceLayout` from `storeHelpers.ts`.
- Create: `tests/fixtures/pages.ts`
- Modify: the tests listed under "Existing tests that change"

**Interfaces:**
- Consumes: Task 4 hooks and actions, Task 5 `generatePageCSS` / `generatePageHTML` / `explainPage`.
- Produces (`tests/fixtures/pages.ts`):
  - `seedPage(kind: ContainerKind, root: Container, view?: { editingItemId?: Level; selectedItemId?: string | null }): void`. It sets state and clears that page's history.
  - `gridRoot(): GridContainer`, `flexRoot(): FlexContainer` (from `useGridPage` / `useFlexPage`)
  - `pageStore(kind): PageStoreApi`
- Component rules:
  - Grid components read from `useGridContainer(...)` and flex components from `useFlexContainer(...)`. Actions come from `useEditor((s) => s.action)`, and `updateItem` call sites become `updateGridItem` / `updateFlexItem`.
  - `App.tsx` picks the sidebar and canvas by `useActiveContainer()?.kind` (at page level this always equals the mode).
  - `CodePanel` shows `generatePageCSS(root)` / `generatePageHTML(root)` / `explainPage(root)` of the active page's root, whatever the level. It keeps today's "select the string" re-render optimisation.
  - `Toolbar` undo/redo/reset go to the active page store. `PresetMenu` lists `GRID_PRESET_OPTIONS` or `FLEX_PRESET_OPTIONS` by the active container's kind and calls `loadPreset(key)`.
  - `tests/setup.ts` `resetAllStores` resets both page stores (`reset()` at page level, `editingItemId: null`, history resumed and cleared), sets mode to grid, then clears `localStorage`.

- [ ] **Step 1: Migrate the listed tests to the new access paths** (no assertion values change). Run: `npm test`. Expected: FAIL. The components still import the old stores, so the migrated tests fail. Note which ones.
- [ ] **Step 2: Refactor the components and `App.tsx`** to the page stores. Leave the old store files in place for now. Run: `npm test && npm run typecheck && npm run lint`. Expected: PASS.
- [ ] **Step 3: Commit**: `Switch the app to the page stores`, with bullets: components read the active container through editor hooks; updateItem split into updateGridItem/updateFlexItem; code panel exports the whole page; listed tests migrated to the new access paths with unchanged assertions.
- [ ] **Step 4: Delete the old stores and dead types.** Run: `npm test && npm run typecheck && npm run lint`. Expected: PASS, the same number of test cases as before Task 6 plus the new ones from Tasks 1–5. Then confirm `grep -rE "useGridStore|useFlexStore|gridStore|flexStore" src tests` finds nothing.
- [ ] **Step 5: Commit**: `Remove the old grid and flex stores`, with bullets: gridStore.ts, flexStore.ts and their action types deleted; unused storeHelpers removed.
- [ ] **Step 6: Visual check and E2E** (dev server check first; skip if it's down). Take screenshots of Grid and Flex mode at 1440px, check the console has no errors, and run `npm run test:e2e`. Expected: the existing E2E suite passes unchanged. The final report reminds Ben to reload with his real saved layouts and confirm they're intact.

---

### Task 7a: Canvas style helpers and nested preview (Wave 2)

**Files:**
- Create: `src/lib/canvasStyles.ts`
- Create: `src/components/NestedPreview.tsx`
- Test: `tests/unit/canvasStyles.test.ts`, `tests/component/NestedPreview.test.tsx`

**Interfaces:**
- Consumes: Task 1 types, `textColorOn`, `trackToString`, `sizeToCSS`.
- Produces (`src/lib/canvasStyles.ts`), all returning `React.CSSProperties`:
  - `gridContainerStyle(c: GridContainer)` / `flexContainerStyle(c: FlexContainer)` / `containerStyle(c: Container)`: the `display`, tracks, gap and alignment the canvases use today (copied from `Canvas.tsx` / `FlexCanvas.tsx`; the canvases switch to them in 7b)
  - `gridItemPlacement(item: GridItem)` / `flexItemPlacement(item: FlexItem)`: grid-column/row, or flex/order/align-self
  - `plainItemChrome(color: string, selected: boolean)`: today's item look (background, radius, padding, text colour, shadow and selected ring). Grid items use padding `8px 12px` and flex items `12px 16px`, so take `kind: ContainerKind` as a third parameter.
  - `containerItemChrome(color: string, selected: boolean)`: `padding: 0`, `position: "relative"`, `backgroundColor: "var(--color-bg)"`, radius as today, `boxShadow: inset 0 0 0 2px ${color}` (plus the selected ring when selected). No `border`.
- Produces (`src/components/NestedPreview.tsx`):
  `NestedPreview({ items, kind }: { items: ItemNode[]; kind: ContainerKind })`. It renders the inner items as plain-chrome divs with their placement and labels, `pointerEvents: "none"`, `aria-hidden`. It renders children only, because the parent element is itself the inner container.

- [ ] **Step 1: Write the failing tests.** `tests/unit/canvasStyles.test.ts`: `containerItemChrome("#ff0000", false)` has `padding: 0`, a `boxShadow` containing `inset 0 0 0 2px #ff0000`, and no `border` key. `gridContainerStyle` gives `gridTemplateColumns: "1fr 200px"` for those tracks. `flexContainerStyle` gives `display: "flex"`, `flexWrap: "wrap"` for a wrapping container. `tests/component/NestedPreview.test.tsx`: renders "Logo" and "Nav" for two flex items, each with `pointer-events: none`; a grid item placed 1/3 has `grid-column: 1 / 3`; an empty `items` array renders nothing and doesn't throw.
- [ ] **Step 2: Run them and see them fail.** Run: `npx vitest run tests/unit/canvasStyles.test.ts tests/component/NestedPreview.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement `canvasStyles.ts` and `NestedPreview.tsx`.**
- [ ] **Step 4: Run them and see them pass.** Same command, plus `npm run typecheck`. Expected: PASS.
- [ ] **Step 5: Commit**: `Add canvas style helpers and nested preview`, with bullets: shared container/item style functions for canvases and previews; container item chrome draws its colour without taking layout space; read-only NestedPreview for inner items. Not used by the canvases yet.

---

### Task 7b: Container items on the page canvas: strict look and live preview (Wave 5)

**Files:**
- Modify: `src/components/Canvas/Canvas.tsx`, `src/components/FlexCanvas/FlexCanvas.tsx`
- Test: `tests/component/ContainerItems.test.tsx`

**Interfaces:**
- Consumes: Task 7a `canvasStyles` / `NestedPreview`, Task 5 `itemDisplayLabel`, Task 6 hooks.
- Canvas rules:
  - Both canvases build their container and item styles from `canvasStyles`. Plain items look exactly as today.
  - For an item with `inner`, the item element's style is placement + `containerStyle(inner)` + `containerItemChrome`. It has no padding and no "col / row" caption. Its children are `<NestedPreview>` plus a badge `<span data-testid={`container-badge-${id}`}>` showing `itemDisplayLabel(label)`. The badge is absolutely positioned top-left, `pointerEvents: "none"`, in the item colour with `textColorOn`. Drag, click and resize behave as for plain items, and pointer events on the preview reach the item.
  - A flex item with `inner` can't stay a `<button>`, which can't reliably hold block children as a grid or flex container. It becomes a `<div role="button" tabIndex={0} aria-pressed>`, with Enter/Space handled in Task 8.

- [ ] **Step 1: Write the failing tests** in `tests/component/ContainerItems.test.tsx`, using `seedPage` with a grid root whose item `h` has an inner flex holding `Logo` and `Nav`:
```ts
it("renders the inner items inside the container item", ...)
  expect(within(screen.getByTestId("grid-item-h")).getByText("Logo")).toBeInTheDocument();
it("styles the container item as the inner container, without padding or caption", ...)
  const el = screen.getByTestId("grid-item-h");
  expect(el).toHaveStyle({ display: "flex", padding: "0px" });
  expect(within(el).queryByText(/col \d/)).toBeNull();
it("shows the label as a badge", ...)
  expect(screen.getByTestId("container-badge-h")).toHaveTextContent("Header");
it("selects the parent when an inner preview item is clicked", ...)
  await user.click(screen.getByText("Logo"));
  expect(pageStore("grid").getState().selectedItemId).toBe("h");
it("leaves plain items unchanged", ...)   // plain item still has padding "8px 12px" and the col/row caption
it("renders an empty inner grid without crashing", ...)   // Review Focus 4: inner grid, columns: [], rows: [], items: []
it("renders a grid inside a flex item", ...)               // flex root, item with inner grid → item has display grid
```
- [ ] **Step 2: Run them and see them fail.** Run: `npx vitest run tests/component/ContainerItems.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Use `canvasStyles` and `NestedPreview` in both canvases**, following the rules above.
- [ ] **Step 4: Run them and see them pass.** Run: `npm test && npm run typecheck && npm run lint`. Expected: PASS, with the existing Canvas/FlexCanvas tests unchanged.
- [ ] **Step 5: Commit**: `Show inner layouts live on the page canvas`, with bullets: container items render their inner layout as a real nested grid/flex; no padding or caption so the canvas matches the export; label shown as a corner badge; clicks on the preview select the parent.
- [ ] **Step 6: Visual check** (dev server check first; skip if it's down). Seed a holy-grail page with a flex header via `seedPage` in the browser console, take a 1440px screenshot, and check the console has no errors.

---

### Task 8: Drill-in: enter, exit, empty state and level-aware controls

**Files:**
- Create: `src/components/EditorFrame.tsx` (breadcrumb bar, empty state, Escape listener, and it decides which canvas and sidebar render)
- Create: `src/components/ui/InnerLayoutControls.tsx` (Edit inside / Make container / Remove inner layout)
- Modify: `src/App.tsx` (renders `EditorFrame`), `src/components/Canvas/Canvas.tsx`, `src/components/FlexCanvas/FlexCanvas.tsx` (double-click, Enter), `src/components/Sidebar/ItemList.tsx` and `src/components/FlexSidebar/ItemEditor.tsx` (render `InnerLayoutControls` for the selected item at page level), `src/components/Sidebar/Sidebar.tsx` and `src/components/FlexSidebar/FlexSidebar.tsx` (an "Inside <label> — Grid/Flexbox" header with Remove inner layout when drilled in), `src/lib/usePointerDrag.ts` (Escape listener in the capture phase, plus `preventDefault()`), `src/components/InfoTip.tsx` and `src/components/Toolbar/PresetMenu.tsx` (`preventDefault()` on the Escape they handle)
- Test: `tests/component/DrillIn.test.tsx`

**Interfaces:**
- Consumes: Task 4 `enterItem`, `exitItem`, `makeContainer`, `removeContainer`, `editingItemId`. Task 5 `itemDisplayLabel`. Task 7 canvas markup.
- Produces:
  - `EditorFrame()`. Page level: the canvas for the root kind. Drilled in: a breadcrumb bar `<nav aria-label="Breadcrumb">` with a "Page" button, then the item's `itemDisplayLabel`, then "Actual size" (Task 9) and "Exit" buttons. Below it: if the item has no `inner`, the empty state with buttons "Make it a Grid" / "Make it a Flexbox" (calling `makeContainer(id, kind)`); otherwise the canvas and sidebar for `inner.kind`.
  - `InnerLayoutControls({ itemId }: { itemId: string })`. Shown only at page level. "Edit inside" calls `enterItem`. If the item has `inner`, it also shows "Remove inner layout" with an inline confirm: the first click shows "Remove N items?" with Remove / Cancel buttons; with no children it removes straight away.
  - Canvas: `onDoubleClick` on a root item calls `enterItem(id)`. It's ignored within 400ms of a drop that moved the item (track the last drop time in a ref) (Review Focus 2). Enter on a focused root item calls `enterItem(id)` (`preventDefault()` so a `<button>` doesn't also click). On the `div role="button"` container items from Task 7, Space selects, as a button's would. Grid items get `tabIndex={0}` and a visible focus ring. Inner items (drilled-in canvases) get no double-click or Enter handlers.
  - Escape (window `keydown`, bubble phase, registered by `EditorFrame` while drilled in) calls `exitItem()`, unless `e.defaultPrevented` or the target is an `input`, `textarea`, `select` or `[contenteditable]` (decision 7, Review Focus 1).
  - Toolbar: no change needed beyond Task 6. Presets, Reset and undo already follow the active container through the store. When drilled in on the empty state (`useActiveContainer()` is `null`), the preset menu and Reset are disabled.

- [ ] **Step 1: Write the failing tests** in `tests/component/DrillIn.test.tsx` (render `<App />`, seed a grid page with plain item `h` labelled "Header"):
```ts
it("double-clicking an item shows the breadcrumb and the empty state", ...)
  await user.dblClick(screen.getByTestId("grid-item-h"));
  expect(screen.getByRole("navigation", { name: "Breadcrumb" })).toHaveTextContent("Page›Header");
  expect(screen.getByRole("button", { name: "Make it a Flexbox" })).toBeInTheDocument();
it("Make it a Flexbox shows the flex canvas and flex sidebar for the inner layout", ...)
  // flex-container present with 3 items; sidebar shows "Inside Header — Flexbox"
it("Enter on a focused grid item enters it", ...)
it("the Edit inside button enters the selected item", ...)
it("Escape exits to page level and selects the item", ...)
  await user.keyboard("{Escape}");
  expect(screen.queryByRole("navigation", { name: "Breadcrumb" })).toBeNull();
  expect(pageStore("grid").getState().selectedItemId).toBe("h");
it("Escape while typing in a sidebar field does not exit", ...)   // Review Focus 1
  // focus the gap NumberField inside, type "1", press Escape → breadcrumb still present, field still shows "1"
it("Escape during a drag cancels the drag and stays inside", ...)
it("Escape with the preset menu open closes the menu only", ...)
it("double-click right after a drag does not enter", ...)         // Review Focus 2
  // pointerDown/move/up on grid-item-h to another cell, then dblClick within 400ms → editingItemId null
it("inner items cannot be entered", ...)
  // inside a flex Header: dblClick an inner flex-item → still inside Header, no new breadcrumb level; no Edit inside button
it("Remove inner layout asks first when the container has items", ...)
  // click Remove inner layout → "Remove 3 items?"; Cancel keeps it; Remove → empty state
it("the preset menu inside shows only presets of the inner kind and loads into the inner layout", ...)
  // inside flex Header: menu has "Navbar", not "Holy Grail"; choose Navbar → inner items Logo, Links, Sign in
it("preset menu and Reset are disabled on the empty state", ...)
it("an empty label shows as 'Untitled item' in the breadcrumb and badge", ...)   // Review Focus 3
it("undo inside jumps back to page level for a page-level change", ...)   // UI-level check of Task 4 rule
it("switching mode while inside and back returns inside the same item", ...)
```

- [ ] **Step 2: Run them and see them fail.** Run: `npx vitest run tests/component/DrillIn.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Escape ownership first.** Move `usePointerDrag`'s Escape listener to the capture phase with `preventDefault()`, and add `preventDefault()` to the InfoTip and PresetMenu Escape handlers. Run: `npm test`. Expected: the existing InfoTip, PresetMenu and usePointerDrag tests pass; the DrillIn tests still fail.
- [ ] **Step 4: Commit**: `Let Escape handlers claim the key`, with bullets: drag, InfoTip and preset menu mark the Escape they handle, so the coming exit-on-Escape can ignore it; no behaviour change today.
- [ ] **Step 5: Implement drill-in**, following the rules above.
- [ ] **Step 6: Run them and see them pass.** Run: `npm test && npm run typecheck && npm run lint`. Expected: PASS.
- [ ] **Step 7: Commit**: `Add drill-in editing for container items`, with bullets: enter by double-click, Enter or Edit inside; breadcrumb, Exit and Escape; empty state with Make it a Grid/Flexbox; Remove inner layout with inline confirm; inner items can't be entered; presets and Reset disabled on the empty state.
- [ ] **Step 8: Visual check** (dev server check first; skip if it's down). Take 1440px screenshots of page level, the empty state and inside a flex header, and check the console has no errors. Tab to a grid item, press Enter, then Escape. Focus rings are visible.
- [ ] **Step 9: `/design-review`** (3+ UI files changed, plus new navigation; skip if the dev server is down). Fix its blockers, test-first where they change behaviour, and commit as `Fix design review findings for drill-in`, with one bullet per finding fixed.

---

### Task 9: Actual-size view

**Files:**
- Create: `src/components/ActualSizeView.tsx`
- Modify: `src/components/EditorFrame.tsx` (toggle state, button, hidden page render), `src/components/Canvas/Canvas.tsx` and `src/components/FlexCanvas/FlexCanvas.tsx` (a `staticRoot` prop)
- Test: `tests/component/ActualSize.test.tsx`

**Interfaces:**
- Consumes: Task 7 `NestedPreview` / `canvasStyles`, Task 8 `EditorFrame`.
- Produces:
  - `Canvas({ staticRoot }: { staticRoot?: boolean })` and the same for `FlexCanvas`. When `true`: render the page **root** (not the active container), with no event handlers, no resize handles and no drag preview, `aria-hidden`. Each root item carries `data-item-id={id}`.
  - In `EditorFrame`: `actualSize: boolean` state, reset to `false` whenever `editingItemId` changes (this also covers undo jumps). Turning it on mounts a hidden layer (`position: absolute; inset: 0; visibility: hidden; pointer-events: none`) over the **whole editor area, including the breadcrumb bar**, so it has the page-level canvas size. The layer holds the root-kind canvas with `staticRoot`. A `useLayoutEffect` measures `[data-item-id="<editingItemId>"]` with `getBoundingClientRect()`, re-measures on `window` `resize`, and then unmounts the layer once measured.
  - `ActualSizeView({ container, label, width, height }: { container: Container; label: string; width: number; height: number })`. It renders a `width × height` px box styled with `containerStyle(container)`, holding `NestedPreview`, centred in the canvas area, view-only. Above it is the caption `${itemDisplayLabel(label)} — ${Math.round(width)} × ${Math.round(height)}px`.
  - The "Actual size" button has `aria-pressed`. While it's on, the editable canvas is replaced by `ActualSizeView`, and the sidebar controls stay visible but don't change the view until it's switched off. Editing while it's on is a non-goal; the sidebar is not disabled.

- [ ] **Step 1: Write the failing tests** in `tests/component/ActualSize.test.tsx`. Mock `Element.prototype.getBoundingClientRect` to return `{ width: 912, height: 80 }` for `[data-item-id="h"]`:
```ts
it("shows the inner layout at the measured on-page size", ...)
  await user.click(screen.getByRole("button", { name: "Actual size" }));
  expect(screen.getByText("Header — 912 × 80px")).toBeInTheDocument();
  expect(screen.getByTestId("actual-size-box")).toHaveStyle({ width: "912px", height: "80px", display: "flex" });
it("is view-only", ...)
  // inner items inside actual-size-box have no click effect: clicking one leaves selectedItemId null
it("turns off when exiting or when undo moves the view", ...)
it("re-measures on window resize", ...)   // change mock to 600×80, fire resize → "Header — 600 × 80px"
it("handles an item rendered at 0×0", ...)   // Review Focus 5: mock 0×0 → "Header — 0 × 0px", no console error
it("removes the hidden page layer after measuring", ...)   // no aria-hidden static canvas left in the DOM
```

- [ ] **Step 2: Run them and see them fail.** Run: `npx vitest run tests/component/ActualSize.test.tsx`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run them and see them pass.** Run: `npm test && npm run typecheck && npm run lint`. Expected: PASS.
- [ ] **Step 5: Commit**: `Add the Actual size view`, with bullets: toggle in the breadcrumb bar; measures the item from a hidden page render each time it turns on and on window resize; view-only box at the real size with a size caption; turns off when the view level changes.
- [ ] **Step 6: Visual check** (dev server check first; skip if it's down). Inside the holy-grail header, toggle Actual size. Check the caption matches the header's size at page level, at 1440px and 1024px, with no console errors.

---

### Task 10: End-to-end tests and CLAUDE.md

**Files:**
- Create: `tests/e2e/nested.spec.ts`
- Modify: `CLAUDE.md` (only after Ben approves the before/after)

- [ ] **Step 1 (Wave 7, alongside Task 9): Write the E2E tests**, then commit them as `Add end-to-end tests for nested layouts` (bullets: one per flow). Then do the red run from Step 2.
```ts
test("build a grid page with a flex navbar header", ...)
  // load Holy Grail → dblclick Header → Make it a Flexbox → presets: Navbar → Exit
  // page canvas Header contains "Logo", "Links", "Sign in"; HTML tab contains '<div class="item-1">\n    <div class="item-1-1">Logo</div>'
  // CSS tab contains ".item-1 {" with both "grid-column: 1 / 4;" and "display: flex;"
test("pasted output matches the canvas", ...)
  // copy CSS+HTML into a blank page (page.setContent); the bounding box of .item-1-1 is within 1px of the canvas Logo item's box, relative to their containers
test("nested layouts and both pages survive a reload", ...)
test("old saved layouts appear after the upgrade", ...)
  // addInitScript sets css-tools-grid-layout / css-tools-flex-layout to legacy JSON and no new keys → labels visible in both modes; legacy keys unchanged
test("keyboard-only drill-in", ...)   // Tab to Header, Enter, Make it a Grid via keyboard, Escape
test("Actual size caption matches the header's page size", ...)
```
- [ ] **Step 2: See them fail, then pass** (dev server check first; if it's down, skip Steps 2–3 and report it). The red run happens in Wave 7. Ben's server serves the main checkout, which is still at the end of Wave 6, so `npx playwright test tests/e2e/nested.spec.ts` run from the Task 10 worktree must show the Actual-size test failing. Record that output for the report. The drill-in flows were already shown red by the Task 8 component tests, so they may pass here. In Wave 8, run the same command. Expected: PASS. Commit any fixes as `Fix nested layout E2E findings`.
- [ ] **Step 3: Run the full E2E suite.** Run: `npm run test:e2e`. Expected: all specs pass.
- [ ] **Step 4: Update CLAUDE.md** (pre-approved by Ben with this plan). The changes: "What this is" mentions nesting. Architecture: replace `gridStore.ts`/`flexStore.ts` with `pageStore.ts`, `pages.ts`, `editor.ts`; add `containerOps.ts`, `presets.ts`, `tree.ts`, `layoutPersistence.ts`, `pageOutput.ts`, `canvasStyles.ts`, `EditorFrame.tsx`, `NestedPreview.tsx`, `ActualSizeView.tsx`, `ui/InnerLayoutControls.tsx`. Data model: add the Container / ItemNode types and `MAX_NESTING_DEPTH`. Stack: "one store module instantiated per page". Output formats: add the nested CSS and HTML examples. E2E list: add the nested flows. Also add nested layouts to the feature description so "features not listed here" no longer applies. Commit as `Document nested layouts in CLAUDE.md`, with one bullet per section changed, and put the before/after diff in the final report.
- [ ] **Step 5: Final checks.** `npm test && npm run typecheck && npm run lint && npm run build`. Run `/design-review` on the whole feature (skip if the dev server is down). Dispatch a code-reviewer agent on `main..feat/nested-layouts`. Fix confirmed findings test-first, and commit as `Fix final review findings`, with one bullet per finding.
- [ ] **Step 6: Scope check.** Check every change serves the spec. Revert anything out of scope as a new commit (`Revert out-of-scope change to <file>`) and list it in the report.
- [ ] **Step 7: Final report** (see "Running the plan"), then superpowers:finishing-a-development-branch.
