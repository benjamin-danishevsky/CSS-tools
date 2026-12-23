import { test, expect, type Page } from "@playwright/test";

// End-to-end coverage of the Flexbox editor. Run with `npm run test:e2e`
// against the dev server (Playwright reuses one already running on 5173).

// Columns and Rows both have a button named "+ Add", and their section has no
// role or name, so the test id is needed to tell them apart.
const addColumnButton = (page: Page) =>
  page
    .getByTestId("columns-section")
    .getByRole("button", { name: "+ Add", exact: true });

// Canvas items share their names with the sidebar rows ("Card 1"), and the
// flex canvas has no role or name, so it is scoped by test id.
const canvasItems = (page: Page) =>
  page.getByTestId("flex-container").getByRole("button");

// The code output (<pre>) and both canvases have no role or accessible name,
// so they are still found by test id.

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("Card Wrap preset in Flex mode shows wrapping output and 6 items", async ({
  page,
}) => {
  await page
    .getByRole("group", { name: "Editor mode" })
    .getByRole("button", { name: "Flexbox", exact: true })
    .click();
  await page.getByRole("button", { name: "Presets", exact: true }).click();
  await page.getByRole("menuitem", { name: "Card Wrap", exact: true }).click();

  await expect(page.getByTestId("code-output")).toContainText(
    "flex-wrap: wrap;",
  );
  await expect(canvasItems(page)).toHaveCount(6);
  await expect(canvasItems(page).first()).toBeVisible();
});

test("mode and both layouts survive a reload", async ({ page }) => {
  await page
    .getByRole("group", { name: "Editor mode" })
    .getByRole("button", { name: "Flexbox", exact: true })
    .click();
  await page.getByRole("button", { name: "Presets", exact: true }).click();
  await page.getByRole("menuitem", { name: "Card Wrap", exact: true }).click();

  await page.reload();
  await expect(page.getByTestId("flex-container")).toBeVisible();
  await expect(canvasItems(page)).toHaveCount(6);

  await page
    .getByRole("group", { name: "Editor mode" })
    .getByRole("button", { name: "Grid", exact: true })
    .click();
  await addColumnButton(page).click();
  await page.reload();
  await expect(page.getByTestId("grid-container")).toBeVisible();
  await expect(page.getByTestId("code-output")).toContainText(
    "grid-template-columns: 1fr 1fr 1fr 1fr;",
  );
});

test("dragging an item onto another reorders it", async ({ page }) => {
  await page
    .getByRole("group", { name: "Editor mode" })
    .getByRole("button", { name: "Flexbox", exact: true })
    .click();
  await page.getByRole("button", { name: "Presets", exact: true }).click();
  await page.getByRole("menuitem", { name: "Card Wrap", exact: true }).click();

  const items = canvasItems(page);
  const from = await items.nth(0).boundingBox();
  const to = await items.nth(2).boundingBox();
  if (!from || !to) throw new Error("items not laid out");

  await page.mouse.move(from.x + from.width / 2, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, {
    steps: 8,
  });
  await page.mouse.up();

  await expect(items.first()).toHaveText("Card 2");
  await expect(items.nth(2)).toHaveText("Card 1");
});
