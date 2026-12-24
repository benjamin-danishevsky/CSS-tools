import { test, expect, type Locator, type Page } from "@playwright/test";

// End-to-end coverage of nested layouts: drilling into a page item, giving it
// an inner grid or flexbox, and the nested export. Run with `npm run test:e2e`
// against the dev server (Playwright reuses one already running on 5173).

const button = (page: Page, name: string) =>
  page.getByRole("button", { name, exact: true });

// The code output and both canvases have no role or accessible name, so they
// are found by test id.
const code = (page: Page) => page.getByTestId("code-output");
const gridCanvas = (page: Page) => page.getByTestId("grid-container");
const flexCanvas = (page: Page) => page.getByTestId("flex-container");

/** The page-level canvas item that holds an inner layout, found by its badge. */
const containerItem = (canvas: Locator, label: string) =>
  canvas.locator("[data-item-id]").filter({
    has: canvas
      .page()
      .locator('[data-testid^="container-badge-"]')
      .getByText(label, { exact: true }),
  });

async function switchMode(page: Page, name: "Grid" | "Flexbox") {
  await page
    .getByRole("group", { name: "Editor mode" })
    .getByRole("button", { name, exact: true })
    .click();
}

async function loadPreset(page: Page, name: string) {
  await button(page, "Presets").click();
  await page.getByRole("menuitem", { name, exact: true }).click();
}

async function showTab(page: Page, name: "css" | "html") {
  await page.getByRole("tab", { name: new RegExp(`^${name}$`, "i") }).click();
}

/** The code panel's text with its line breaks and indentation kept. */
async function codeText(page: Page, tab: "css" | "html") {
  await showTab(page, tab);
  return (await code(page).textContent()) ?? "";
}

/** Holy Grail page whose Header holds a flex navbar; ends at page level. */
async function buildNavbarPage(page: Page) {
  await loadPreset(page, "Holy Grail");
  await gridCanvas(page)
    .getByRole("button", { name: /^Header/ })
    .dblclick();
  await button(page, "Make it a Flexbox").click();
  await loadPreset(page, "Navbar");
  await button(page, "Exit").click();
}

async function box(locator: Locator) {
  const rect = await locator.boundingBox();
  if (!rect) throw new Error("element is not laid out");
  return rect;
}

/** `child`'s box measured from the top-left corner of `parent`. */
async function relativeBox(child: Locator, parent: Locator) {
  const c = await box(child);
  const p = await box(parent);
  return { x: c.x - p.x, y: c.y - p.y, width: c.width, height: c.height };
}

/** Press Tab until `target` has focus, as a keyboard user would. */
async function tabTo(page: Page, target: Locator) {
  await expect(target).toBeVisible();
  for (let presses = 0; presses < 100; presses++) {
    await page.keyboard.press("Tab");
    if (await target.evaluate((el) => el === document.activeElement)) return;
  }
  throw new Error("Tab never reached the target");
}

test.beforeEach(async ({ page }) => {
  await page.goto("/");
});

test("build a grid page with a flex navbar header", async ({ page }) => {
  await buildNavbarPage(page);

  await expect(
    page.getByRole("navigation", { name: "Breadcrumb" }),
  ).toHaveCount(0);
  const header = containerItem(gridCanvas(page), "Header");
  for (const label of ["Logo", "Links", "Sign in"]) {
    await expect(header.getByText(label, { exact: true })).toBeVisible();
  }

  expect(await codeText(page, "html")).toContain(
    '<div class="item-1">\n    <div class="item-1-1">Logo</div>',
  );

  const itemRule = (await codeText(page, "css")).match(
    /\.item-1 \{[^}]*\}/,
  )?.[0];
  expect(itemRule).toContain("grid-column: 1 / 4;");
  expect(itemRule).toContain("display: flex;");
});

test("pasted output matches the canvas", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await buildNavbarPage(page);

  await showTab(page, "css");
  await button(page, "Copy CSS").click();
  await expect(button(page, "Copied!")).toBeVisible();
  const css = await page.evaluate(() => navigator.clipboard.readText());

  await showTab(page, "html");
  await button(page, "Copy HTML").click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain('<div class="container">');
  const html = await page.evaluate(() => navigator.clipboard.readText());

  const container = gridCanvas(page);
  const header = containerItem(container, "Header");
  const size = await box(container);

  // The export carries layout only. Give the pasted leaves the same padding
  // and type as the canvas's leaf items, or their sizes could not be compared.
  const leafLook = await header
    .getByText("Logo", { exact: true })
    .evaluate((el) => {
      const style = getComputedStyle(el);
      return [
        "padding",
        "font-family",
        "font-size",
        "font-weight",
        "line-height",
      ]
        .map((name) => `${name}: ${style.getPropertyValue(name)};`)
        .join(" ");
    });

  const pasted = await context.newPage();
  await pasted.setContent(`<!DOCTYPE html>
<style>
* { box-sizing: border-box; }
body { margin: 0; }
.container { width: ${size.width}px; height: ${size.height}px; }
.item-1-1, .item-1-2, .item-1-3 { ${leafLook} }
${css}
</style>
${html}`);

  const pairs: [Locator, Locator, Locator, Locator][] = [
    [
      header,
      container,
      pasted.locator(".item-1"),
      pasted.locator(".container"),
    ],
    ...["Logo", "Links", "Sign in"].map(
      (label, index): [Locator, Locator, Locator, Locator] => [
        header.getByText(label, { exact: true }),
        header,
        pasted.locator(`.item-1-${index + 1}`),
        pasted.locator(".item-1"),
      ],
    ),
  ];
  for (const [canvasEl, canvasParent, pastedEl, pastedParent] of pairs) {
    const expected = await relativeBox(canvasEl, canvasParent);
    const actual = await relativeBox(pastedEl, pastedParent);
    for (const side of ["x", "y", "width", "height"] as const) {
      expect(Math.abs(actual[side] - expected[side])).toBeLessThanOrEqual(1);
    }
  }
});

test("nested layouts and both pages survive a reload", async ({ page }) => {
  await buildNavbarPage(page);

  await switchMode(page, "Flexbox");
  await loadPreset(page, "Card Wrap");
  await flexCanvas(page)
    .getByRole("button", { name: "Card 1", exact: true })
    .dblclick();
  await button(page, "Make it a Grid").click();
  await loadPreset(page, "Split Screen");
  await button(page, "Exit").click();

  const flexCss = await codeText(page, "css");
  const flexHtml = await codeText(page, "html");
  await switchMode(page, "Grid");
  const gridCss = await codeText(page, "css");
  const gridHtml = await codeText(page, "html");
  await switchMode(page, "Flexbox");

  await page.reload();

  const card = containerItem(flexCanvas(page), "Card 1");
  await expect(card.getByText("Left", { exact: true })).toBeVisible();
  await expect(card.getByText("Right", { exact: true })).toBeVisible();
  expect(await codeText(page, "css")).toBe(flexCss);
  expect(await codeText(page, "html")).toBe(flexHtml);
  expect(flexHtml).toContain('<div class="item-1-1">Left</div>');

  await switchMode(page, "Grid");
  const header = containerItem(gridCanvas(page), "Header");
  await expect(header.getByText("Sign in", { exact: true })).toBeVisible();
  expect(await codeText(page, "css")).toBe(gridCss);
  expect(await codeText(page, "html")).toBe(gridHtml);
  expect(gridHtml).toContain('<div class="item-1-1">Logo</div>');
});

test("old saved layouts appear after the upgrade", async ({ page }) => {
  // What the grid and flex stores before the page stores wrote.
  const legacy = {
    "css-tools-grid-layout": JSON.stringify({
      state: {
        columns: [
          { id: "track-1", value: 200, unit: "px" },
          { id: "track-2", value: 1, unit: "fr" },
        ],
        rows: [{ id: "track-3", value: 1, unit: "fr" }],
        gap: { row: 12, column: 12 },
        justifyItems: "stretch",
        alignItems: "stretch",
        justifyContent: "stretch",
        alignContent: "stretch",
        items: [
          {
            id: "item-1",
            label: "TEST_FEATURE_Old grid item",
            color: "#6c5ce7",
            gridColumnStart: 1,
            gridColumnEnd: 3,
            gridRowStart: 1,
            gridRowEnd: 2,
          },
        ],
        gridTemplateAreas: null,
      },
      version: 1,
    }),
    "css-tools-flex-layout": JSON.stringify({
      state: {
        direction: "column",
        wrap: "nowrap",
        justifyContent: "center",
        alignItems: "stretch",
        alignContent: "stretch",
        gap: { row: 8, column: 8 },
        items: [
          {
            id: "flex-item-1",
            label: "TEST_FEATURE_Old flex item",
            color: "#00b894",
            grow: 0,
            shrink: 1,
            basis: { value: 0, unit: "auto" },
            order: 0,
          },
        ],
      },
      version: 1,
    }),
  };
  // Seeded once per tab, so a reload cannot hide a rewrite of the old keys.
  await page.addInitScript((saved) => {
    if (sessionStorage.getItem("seeded")) return;
    localStorage.clear();
    for (const [key, value] of Object.entries(saved)) {
      localStorage.setItem(key, value);
    }
    sessionStorage.setItem("seeded", "yes");
  }, legacy);
  await page.reload();

  await expect(
    gridCanvas(page).getByText("TEST_FEATURE_Old grid item"),
  ).toBeVisible();
  await expect(code(page)).toContainText("grid-template-columns: 200px 1fr;");
  // An edit saves the page, which must go to the new key only.
  await button(page, "+ Add Item").click();

  await switchMode(page, "Flexbox");
  await expect(
    flexCanvas(page).getByText("TEST_FEATURE_Old flex item"),
  ).toBeVisible();
  await expect(code(page)).toContainText("flex-direction: column;");
  await button(page, "Add item").click();

  await page.reload();
  await expect(
    flexCanvas(page).getByText("TEST_FEATURE_Old flex item"),
  ).toBeVisible();
  const stored = await page.evaluate(
    (keys) =>
      Object.fromEntries(keys.map((key) => [key, localStorage.getItem(key)])),
    Object.keys(legacy),
  );
  expect(stored).toEqual(legacy);
});

test("keyboard-only drill-in", async ({ page }) => {
  await tabTo(page, button(page, "Presets"));
  await page.keyboard.press("Enter");
  // The menu opens with its first entry focused.
  await expect(
    page.getByRole("menuitem", { name: "Holy Grail", exact: true }),
  ).toBeFocused();
  await page.keyboard.press("Enter");

  const header = gridCanvas(page).getByRole("button", { name: /^Header/ });
  await tabTo(page, header);
  await page.keyboard.press("Enter");
  const breadcrumb = page.getByRole("navigation", { name: "Breadcrumb" });
  await expect(breadcrumb).toContainText("Header");

  await tabTo(page, button(page, "Make it a Grid"));
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("heading", { name: "Inside Header — Grid" }),
  ).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(breadcrumb).toHaveCount(0);
  await expect(containerItem(gridCanvas(page), "Header")).toBeFocused();
  await expect(code(page)).toContainText(
    /\.item-1 \{[^}]*grid-column: 1 \/ 4;[^}]*display: grid;/,
  );
});

test("Actual size caption matches the header's page size", async ({ page }) => {
  await buildNavbarPage(page);
  const header = containerItem(gridCanvas(page), "Header");
  const onPage = await box(header);

  await header.dblclick();
  const toggle = button(page, "Actual size");
  await toggle.click();

  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByTestId("actual-size-box")).toBeVisible();
  const caption = page.getByText(/^Header — \d+ × \d+px$/);
  await expect(caption).toBeVisible();
  const [, width, height] =
    (await caption.textContent())?.match(/(\d+) × (\d+)px/) ?? [];
  expect(
    Math.abs(Number(width) - Math.round(onPage.width)),
  ).toBeLessThanOrEqual(1);
  expect(
    Math.abs(Number(height) - Math.round(onPage.height)),
  ).toBeLessThanOrEqual(1);
});
