// pages: /, /authors
import { expect, test, type Locator, type Page } from "@playwright/test";

import { waitForHydration } from "./support/hydration";
import { signIn } from "./support/sign-in";
import { signInAsAdmin } from "./support/sign-in-as-admin";

const CHANGE_TAG = { tag: ["@responsive-header-and-layout-polish"] };
const AUTHOR_EMAIL = "author5@example.test";
const SMALLEST_PHONE = { width: 320, height: 700 };
const PHONE = { width: 390, height: 844 };
const NARROWEST_ROW = { width: 640, height: 800 };
const MIDDLE = { width: 896, height: 800 };
const TABLET = { width: 1024, height: 800 };
const DESKTOP = { width: 1440, height: 900 };
const FULL_LOGO_PX = 40;
const FULL_LABEL_PX = 14;
const SMALLEST_LABEL_PX = 13;
const PANEL_LABEL_PX = 16;
const SMALLEST_ROW_PX = 44;
const TABS_TO_CHECK = 6;
/** How far apart the vertical centres of two things on one row may be. */
const SAME_ROW_TOLERANCE_PX = 2;

const header = (page: Page) => page.getByRole("banner");
const wordmark = (page: Page) => header(page).getByRole("link", { name: "Поэтический Хаб" });
const menuButton = (page: Page) => header(page).getByRole("button", { name: "Меню" });
const themeToggle = (page: Page) => header(page).getByRole("button", { name: "Тёмная тема" });

function signedInItems(page: Page): readonly Locator[] {
  const banner = header(page);
  return [
    banner.getByRole("link", { name: "Наши авторы" }),
    banner.getByRole("link", { name: "Мастерская поэта" }),
    banner.getByRole("button", { name: "Выйти" }),
  ];
}

interface ItemLayout {
  readonly top: number;
  readonly height: number;
  readonly fontPx: number;
  readonly textLines: number;
}

function layoutOf(item: Locator): Promise<ItemLayout> {
  return item.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const range = document.createRange();
    range.selectNodeContents(element);
    const lineTops = Array.from(range.getClientRects(), (rect) => Math.round(rect.top));
    return {
      top: box.top,
      height: box.height,
      fontPx: Number.parseFloat(getComputedStyle(element).fontSize),
      textLines: new Set(lineTops).size,
    };
  });
}

async function readLayouts(items: readonly Locator[]): Promise<ItemLayout[]> {
  const pending = items.map(layoutOf);
  return Promise.all(pending);
}

const centre = (layout: ItemLayout) => layout.top + layout.height / 2;

function expectOneRow(mark: ItemLayout, layouts: readonly ItemLayout[]) {
  for (const layout of layouts) {
    const apart = Math.abs(centre(layout) - centre(mark));
    expect(apart).toBeLessThanOrEqual(SAME_ROW_TOLERANCE_PX);
    expect(layout.textLines).toBe(1);
  }
}

/** The heights of the panel's rows: the nav's direct children that are shown. */
function rowHeights(page: Page): Promise<number[]> {
  return page.locator("header nav > *").evaluateAll((rows) => {
    const heights = rows.map((row) => row.getBoundingClientRect().height);
    return heights.filter((height) => height > 0);
  });
}

/** How many movements run in the menu and on its button. */
function runningMovements(page: Page): Promise<number> {
  return page.evaluate(() => {
    const parts = document.querySelectorAll("header nav, header button[aria-controls]");
    const counts = Array.from(parts, (part) => part.getAnimations({ subtree: true }).length);
    return counts.reduce((total, count) => total + count, 0);
  });
}

function navVisibility(page: Page): Promise<string> {
  return page.locator("header nav").evaluate((nav) => getComputedStyle(nav).visibility);
}

function sidewaysOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

async function openAuthors(page: Page, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport);
  await page.goto("/authors");
  await waitForHydration(page);
}

// implements FR-1 of responsive-header-and-layout-polish
test("a signed-in reader's header is one row of equal, unwrapped labels on wide screens", CHANGE_TAG, async ({ page }) => {
  await signIn(page, AUTHOR_EMAIL);

  for (const viewport of [NARROWEST_ROW, MIDDLE, DESKTOP]) {
    await openAuthors(page, viewport);
    const items = signedInItems(page);
    await expect(items[2]).toBeVisible();
    await expect(menuButton(page)).toBeHidden();
    const layouts = await readLayouts(items);
    const mark = await layoutOf(wordmark(page));
    const fontSizes = new Set(layouts.map((layout) => layout.fontPx));
    expect(fontSizes.size).toBe(1);
    expect(layouts[0].fontPx).toBeGreaterThanOrEqual(SMALLEST_LABEL_PX);
    expect(layouts[0].fontPx).toBeLessThanOrEqual(FULL_LABEL_PX);
    expect(mark.textLines).toBe(1);
    expectOneRow(mark, layouts);
    if (viewport === DESKTOP) {
      // The wordmark is a picture: the whole mark is the link's height.
      expect(mark.height).toBe(FULL_LOGO_PX);
      expect(layouts[0].fontPx).toBe(FULL_LABEL_PX);
    }
    expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
  }
});

// implements FR-1 of responsive-header-and-layout-polish: the widest set of items on the narrowest row
test("an admin's header is still one row at 640px", CHANGE_TAG, async ({ page }) => {
  await signInAsAdmin(page);
  await openAuthors(page, NARROWEST_ROW);
  const adminLink = header(page).getByRole("link", { name: "Админка" });
  await expect(adminLink).toBeVisible();

  const layouts = await readLayouts([...signedInItems(page), adminLink]);
  const mark = await layoutOf(wordmark(page));

  expectOneRow(mark, layouts);
  // The theme button has an icon and no text, so only its place on the row is checked.
  const toggle = await layoutOf(themeToggle(page));
  expect(Math.abs(centre(toggle) - centre(mark))).toBeLessThanOrEqual(SAME_ROW_TOLERANCE_PX);
  const fontSizes = new Set(layouts.map((layout) => layout.fontPx));
  expect(fontSizes.size).toBe(1);
  expect(layouts[0].fontPx).toBeLessThan(FULL_LABEL_PX);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
});

// implements FR-1 and FR-2 of responsive-header-and-layout-polish
test("on the smallest phone the wordmark and «Меню» share a row", CHANGE_TAG, async ({ page }) => {
  await openAuthors(page, SMALLEST_PHONE);

  const mark = await layoutOf(wordmark(page));
  const button = await layoutOf(menuButton(page));

  expect(mark.textLines).toBe(1);
  expect(button.top).toBeLessThan(mark.top + mark.height);
  expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
});

// implements FR-2 and FR-5 of responsive-header-and-layout-polish
test("on a phone the menu is closed to the eye and to Tab, and opens one item per line", CHANGE_TAG, async ({ page }) => {
  await signIn(page, AUTHOR_EMAIL);
  await openAuthors(page, PHONE);
  const items = signedInItems(page);
  await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
  for (const item of items) await expect(item).toBeHidden();
  await menuButton(page).focus();
  for (let step = 0; step < TABS_TO_CHECK; step += 1) {
    await page.keyboard.press("Tab");
    const inNav = await page.evaluate(() => document.activeElement?.closest("header nav") !== null);
    expect(inNav).toBe(false);
  }

  await menuButton(page).click();

  await expect(menuButton(page)).toHaveAttribute("aria-expanded", "true");
  expect(await runningMovements(page)).toBeGreaterThan(0);
  for (const item of items) await expect(item).toBeVisible();
  await expect.poll(() => runningMovements(page)).toBe(0);
  const layouts = await readLayouts(items);
  for (const [index, layout] of layouts.entries()) {
    expect(layout.fontPx).toBe(PANEL_LABEL_PX);
    if (index > 0) expect(layout.top).toBeGreaterThan(layouts[index - 1].top);
  }

  const heights = await rowHeights(page);
  // The theme button has a row of its own after the items.
  await expect(themeToggle(page)).toBeVisible();
  expect(heights).toHaveLength(items.length + 1);
  for (const height of heights) expect(height).toBeGreaterThanOrEqual(SMALLEST_ROW_PX);
  const toggle = await layoutOf(themeToggle(page));
  expect(toggle.top).toBeGreaterThan(layouts[layouts.length - 1].top);

  await menuButton(page).click();

  // Still there while it moves, hidden once the closing movement has ended.
  expect(await navVisibility(page)).toBe("visible");
  for (const item of items) await expect(item).toBeHidden();
  await expect(themeToggle(page)).toBeHidden();
});

// implements FR-3 of responsive-header-and-layout-polish
test("the wordmark and browser Back leave the menu closed", CHANGE_TAG, async ({ page }) => {
  await page.setViewportSize(PHONE);
  await page.goto("/");
  await waitForHydration(page);
  await menuButton(page).click();
  await header(page).getByRole("link", { name: "Наши авторы" }).click();
  await expect(page).toHaveURL(/\/authors$/);
  await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");

  await menuButton(page).click();
  await page.goBack();

  await expect(page).toHaveURL(/\/$/);
  await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");

  await menuButton(page).click();
  await wordmark(page).click();

  await expect(menuButton(page)).toHaveAttribute("aria-expanded", "false");
});

// implements FR-2 of responsive-header-and-layout-polish
test("from 40em the navigation shows and there is no «Меню»", CHANGE_TAG, async ({ page }) => {
  await openAuthors(page, TABLET);

  await expect(header(page).getByRole("link", { name: "Наши авторы" })).toBeVisible();
  await expect(header(page).getByRole("link", { name: "Войти" })).toBeVisible();
  await expect(menuButton(page)).toBeHidden();
});

// implements FR-5 of responsive-header-and-layout-polish
test("with reduced motion the menu appears and disappears at once", CHANGE_TAG, async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await openAuthors(page, PHONE);

  await menuButton(page).click();
  const openingMoves = await runningMovements(page);
  await menuButton(page).click();
  const visibility = await navVisibility(page);

  expect(openingMoves).toBe(0);
  expect(visibility).toBe("hidden");
});

// implements FR-5 of responsive-header-and-layout-polish: a resized window replays no closing
test("narrowing the window leaves a resting menu hidden at once", CHANGE_TAG, async ({ page }) => {
  await openAuthors(page, PHONE);
  await menuButton(page).click();
  await menuButton(page).click();
  await expect.poll(() => navVisibility(page)).toBe("hidden");
  await expect(page.locator("header nav")).toHaveAttribute("data-moving", "false");
  await page.setViewportSize(TABLET);
  await expect(menuButton(page)).toBeHidden();

  await page.setViewportSize(PHONE);
  await expect(menuButton(page)).toBeVisible();

  expect(await navVisibility(page)).toBe("hidden");
  expect(await runningMovements(page)).toBe(0);
});
