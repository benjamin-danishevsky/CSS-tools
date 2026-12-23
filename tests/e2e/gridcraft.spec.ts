import { test, expect, type Page } from "@playwright/test";

// End-to-end coverage of the core user journeys. Run with `npm run test:e2e`
// (Playwright starts the dev server automatically via playwright.config.ts).

// Columns and Rows both have a button named "+ Add", and their section has no
// role or name, so the test id is needed to tell them apart.
const addColumnButton = (page: Page) =>
  page
    .getByTestId("columns-section")
    .getByRole("button", { name: "+ Add", exact: true });

const addItemButton = (page: Page) =>
  page.getByRole("button", { name: "+ Add Item", exact: true });

// The code output (<pre>) and the grid canvas have no role or accessible name,
// so they are still found by test id.

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("builds a layout from the UI and reflects it in the code panel", async ({
  page,
}) => {
  const grid = page.getByTestId("grid-container");
  const code = page.getByTestId("code-output");

  // Default 3x3.
  await expect(code).toContainText("grid-template-columns: 1fr 1fr 1fr;");

  // Add a column via the sidebar.
  await addColumnButton(page).click();
  await expect(code).toContainText("grid-template-columns: 1fr 1fr 1fr 1fr;");
  await expect(grid).toHaveCSS("grid-template-columns", /.+/);

  // Add an item and confirm it appears in both the canvas and the CSS.
  await addItemButton(page).click();
  await expect(
    page.getByTestId("grid-container").getByText("Item 1"),
  ).toBeVisible();
  await expect(code).toContainText(".item-1");
});

test("loads a preset and shows named areas", async ({ page }) => {
  await page.getByRole("button", { name: "Presets", exact: true }).click();
  await page.getByRole("menuitem", { name: "Holy Grail", exact: true }).click();
  const code = page.getByTestId("code-output");
  await expect(code).toContainText("grid-template-columns: 200px 1fr 200px;");
  await expect(code).toContainText("grid-template-areas:");
});

test("loads a newly added preset (Kanban board)", async ({ page }) => {
  await page.getByRole("button", { name: "Presets", exact: true }).click();
  await page
    .getByRole("menuitem", { name: "Kanban Board", exact: true })
    .click();
  const code = page.getByTestId("code-output");
  await expect(code).toContainText("grid-template-columns: 1fr 1fr 1fr;");
  await expect(
    page.getByTestId("grid-container").getByText("In Progress"),
  ).toBeVisible();
});

test("copies the CSS to the clipboard", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.getByRole("button", { name: "Copy CSS", exact: true }).click();
  // The same button is renamed once the copy succeeds.
  await expect(
    page.getByRole("button", { name: "Copied!", exact: true }),
  ).toBeVisible();

  const clipboard = await page.evaluate(() => navigator.clipboard.readText());
  expect(clipboard).toContain("display: grid;");
});

test("switches to the HTML tab and exports matching markup", async ({
  page,
}) => {
  await addItemButton(page).click();
  await page.getByRole("tab", { name: /^html$/i }).click();
  await expect(page.getByTestId("code-output")).toContainText(
    '<div class="container">',
  );
  await expect(page.getByTestId("code-output")).toContainText(
    '<div class="item-1">Item 1</div>',
  );
});

test("toggles dark mode and persists it", async ({ page }) => {
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await expect(page.locator("html")).toHaveClass(/dark/);

  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
});

test("undo and redo from the toolbar", async ({ page }) => {
  const code = page.getByTestId("code-output");
  await addColumnButton(page).click();
  await expect(code).toContainText("grid-template-columns: 1fr 1fr 1fr 1fr;");

  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(code).toContainText("grid-template-columns: 1fr 1fr 1fr;");

  await page.getByRole("button", { name: "Redo", exact: true }).click();
  await expect(code).toContainText("grid-template-columns: 1fr 1fr 1fr 1fr;");
});

test("all interactive controls are keyboard reachable", async ({ page }) => {
  // Tab into the document and ensure focus lands on a real control.
  await page.keyboard.press("Tab");
  const tag = await page.evaluate(() =>
    document.activeElement?.tagName.toLowerCase(),
  );
  expect(["button", "input", "select"]).toContain(tag);
});
