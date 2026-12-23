import { test, expect } from "@playwright/test";

// Real-browser keyboard checks (jsdom cannot model the browser's own Tab move).

test("Tab out of the open Presets menu continues after the Presets button", async ({
  page,
}) => {
  await page.goto("/");
  const trigger = page.getByRole("button", { name: "Presets", exact: true });
  await trigger.click();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Tab");

  await expect(page.getByRole("menu")).toHaveCount(0);
  // Focus moves to the next control after Presets, not back to the page start.
  const focused = await trigger.evaluate((button) => {
    const el = document.activeElement;
    return {
      isBody: el === document.body,
      afterTrigger:
        !!el &&
        (button.compareDocumentPosition(el) &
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
  await page.getByRole("button", { name: "+ Add Item", exact: true }).click();
  await page.getByRole("button", { name: "+ Add Item", exact: true }).click();
  await page
    .getByRole("button", { name: /^Remove Item \d+$/ })
    .first()
    .focus();
  await page.keyboard.press("Enter");

  // The anchored name matches the row buttons only, not "Remove Item N".
  const rows = page
    .getByRole("list")
    .getByRole("button", { name: /^Item \d+$/ });
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toBeFocused();
});
