import { test, expect } from "@playwright/test";

// End-to-end coverage of the Flexbox editor. Run with `npm run test:e2e`
// against the dev server (Playwright reuses one already running on 5173).

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("Card Wrap preset in Flex mode shows wrapping output and 6 items", async ({
  page,
}) => {
  await page.getByTestId("mode-flex").click();
  await page.getByTestId("presets-btn").click();
  await page.getByTestId("preset-flex-card-wrap").click();

  await expect(page.getByTestId("code-output")).toContainText(
    "flex-wrap: wrap;",
  );
  await expect(page.getByTestId("flex-item")).toHaveCount(6);
  await expect(page.getByTestId("flex-item").first()).toBeVisible();
});

test("mode and both layouts survive a reload", async ({ page }) => {
  await page.getByTestId("mode-flex").click();
  await page.getByTestId("presets-btn").click();
  await page.getByTestId("preset-flex-card-wrap").click();

  await page.reload();
  await expect(page.getByTestId("flex-container")).toBeVisible();
  await expect(page.getByTestId("flex-item")).toHaveCount(6);

  await page.getByTestId("mode-grid").click();
  await page.getByTestId("add-column-btn").click();
  await page.reload();
  await expect(page.getByTestId("grid-container")).toBeVisible();
  await expect(page.getByTestId("code-output")).toContainText(
    "grid-template-columns: 1fr 1fr 1fr 1fr;",
  );
});

test("dragging an item onto another reorders it", async ({ page }) => {
  await page.getByTestId("mode-flex").click();
  await page.getByTestId("presets-btn").click();
  await page.getByTestId("preset-flex-card-wrap").click();

  const items = page.getByTestId("flex-item");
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
