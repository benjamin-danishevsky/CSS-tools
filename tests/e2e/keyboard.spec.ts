import { test, expect } from "@playwright/test";

// Real-browser keyboard checks (jsdom cannot model the browser's own Tab move).

test("Tab out of the open Presets menu continues after the Presets button", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByTestId("presets-btn").click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Tab");

  await expect(page.getByTestId("presets-menu")).toHaveCount(0);
  // Focus moves to the next control after Presets, not back to the page start.
  const focused = await page.evaluate(() => {
    const el = document.activeElement;
    const trigger = document.querySelector('[data-testid="presets-btn"]');
    return {
      isBody: el === document.body,
      afterTrigger:
        !!trigger &&
        !!el &&
        (trigger.compareDocumentPosition(el) &
          Node.DOCUMENT_POSITION_FOLLOWING) !==
          0,
    };
  });
  expect(focused.isBody).toBe(false);
  expect(focused.afterTrigger).toBe(true);
});

test("removing a grid item with the keyboard keeps focus in the item list", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByTestId("add-item-btn").click();
  await page.getByTestId("add-item-btn").click();
  await page.locator('[data-testid^="remove-item-"]').first().focus();
  await page.keyboard.press("Enter");

  await expect(page.locator('[data-testid^="sidebar-item-"]')).toHaveCount(1);
  await expect(
    page.locator('[data-testid^="sidebar-item-"]').first(),
  ).toBeFocused();
});
