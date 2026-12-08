// pages: /about
import { expect, test, type Page } from "@playwright/test";

import { answerPanel } from "./support/cookie-consent";
import { waitForHydration } from "./support/hydration";

const CHANGE_TAG = { tag: ["@responsive-header-and-layout-polish"] };
const PAGE_HEIGHT = 900;
const PHONE_WIDTH = 390;
/** The two links and the two buttons. */
const ITEM_COUNT = 4;
const TWO_COLUMN_CASES = [
  { width: 420, notice: "above" },
  { width: 600, notice: "beside" },
  { width: 899, notice: "beside" },
] as const;
const ONE_ROW_WIDTH = 900;
const TIGHT_WIDTH = 600;
// The notices are typed into the page: the footer's year comes from the server's cache and grows in 2027.
const SHORT_NOTICE = "© 2026 Поэтический Хаб";
const LONG_NOTICE = "© 2026–2027 Поэтический Хаб";
const LARGE_TEXT_PX = 32;
const LARGE_TEXT_TWO_COLUMN_WIDTHS = [840, 1440];
const GAP_PX = 16;
/** How far apart two edges that should coincide may be. */
const EDGE_TOLERANCE_PX = 1;

interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
}

interface FooterBoxes {
  readonly column: Pick<Box, "left" | "right">;
  readonly notice: Box;
  readonly items: readonly Box[];
  /** How many lines each item's link or button takes. */
  readonly labelLines: readonly number[];
  readonly sidewaysScroll: number;
}

async function typeNotice(page: Page, text: string): Promise<void> {
  const notice = page.locator("footer p").first();
  await notice.evaluate((element, content) => (element.textContent = content), text);
}

async function openAt(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: PAGE_HEIGHT });
  await page.goto("/about");
  await waitForHydration(page);
}

/** The footer's column, its notice and its four list items, as the browser laid them out. */
async function readFooter(page: Page): Promise<FooterBoxes> {
  return page.locator("footer").evaluate((footer) => {
    function boxOf(element: Element) {
      const { left, right, top, bottom } = element.getBoundingClientRect();
      return { left, right, top, bottom };
    }
    const row = footer.firstElementChild as HTMLElement;
    const outer = boxOf(row);
    const style = getComputedStyle(row);
    const column = {
      left: outer.left + parseFloat(style.paddingLeft),
      right: outer.right - parseFloat(style.paddingRight),
    };
    const items = [...footer.querySelectorAll("nav li")].map(boxOf);
    const labels = [...footer.querySelectorAll("nav li > a, nav li > button")];
    const labelLines = labels.map((label) => {
      const lineHeight = parseFloat(getComputedStyle(label).lineHeight);
      const { height } = label.getBoundingClientRect();
      return Math.max(1, Math.round(height / lineHeight));
    });
    const root = document.documentElement;
    return {
      column,
      notice: boxOf(footer.querySelector("p") as Element),
      items,
      labelLines,
      sidewaysScroll: root.scrollWidth - root.clientWidth,
    };
  });
}

function expectSameEdge(actual: number, expected: number): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
}

/** Both gaps are 1rem: 16 px at the default text size, and they grow with the reader's. */
function expectTwoColumns({ items, labelLines }: FooterBoxes, gap = GAP_PX): void {
  const [about, privacy, contact, settings] = items;
  expect(labelLines).toEqual([1, 1, 1, 1]);
  expectSameEdge(privacy.top, about.top);
  expectSameEdge(settings.top, contact.top);
  expectSameEdge(contact.left, about.left);
  expectSameEdge(settings.left, privacy.left);
  expectSameEdge(contact.top - about.bottom, gap);
  expectSameEdge(privacy.left - about.right, gap);
}

function expectNoticeAboveWithinColumn({ column, notice, items, sidewaysScroll }: FooterBoxes): void {
  expect(items[0].top).toBeGreaterThanOrEqual(notice.bottom);
  expectSameEdge(items[0].left, column.left);
  expectSameEdge(notice.left, column.left);
  expect(notice.right).toBeLessThanOrEqual(column.right + EDGE_TOLERANCE_PX);
  for (const item of items) expect(item.right).toBeLessThanOrEqual(column.right + EDGE_TOLERANCE_PX);
  expect(sidewaysScroll).toBe(0);
}

// implements FR-3 of responsive-header-and-layout-polish
test("on a phone the four footer items stand in one column", CHANGE_TAG, async ({ page }) => {
  await openAt(page, PHONE_WIDTH);

  const { items } = await readFooter(page);

  expect(items).toHaveLength(ITEM_COUNT);
  for (const [index, item] of items.entries()) {
    expectSameEdge(item.left, items[0].left);
    if (index > 0) expect(item.top).toBeGreaterThanOrEqual(items[index - 1].bottom);
  }
});

function expectNoticeBesideAtColumnEdges({ column, notice, items }: FooterBoxes): void {
  const [about, privacy] = items;
  expectSameEdge(notice.left, column.left);
  expect(notice.right).toBeLessThanOrEqual(about.left);
  expect(notice.top).toBeLessThan(items[items.length - 1].bottom);
  expectSameEdge(privacy.right, column.right);
}

for (const { width, notice } of TWO_COLUMN_CASES) {
  // implements FR-3 of responsive-header-and-layout-polish
  test(`at ${width} px the footer items stand in two columns, the notice ${notice}`, CHANGE_TAG, async ({ page }) => {
    await openAt(page, width);
    await typeNotice(page, SHORT_NOTICE);

    const boxes = await readFooter(page);

    expectTwoColumns(boxes);
    if (notice === "above") expectNoticeAboveWithinColumn(boxes);
    else expectNoticeBesideAtColumnEdges(boxes);
    expect(boxes.sidewaysScroll).toBe(0);
  });
}

// implements FR-3 of responsive-header-and-layout-polish
test("a failed save's alert is as wide as the two columns", CHANGE_TAG, async ({ page }) => {
  await openAt(page, TIGHT_WIDTH);
  await answerPanel(page, "Принять все");
  await typeNotice(page, SHORT_NOTICE);
  // Read before the failure: an alert that widened the columns would still match them afterwards.
  const before = await readFooter(page);
  await page.route("**/*", (route) => (route.request().method() === "POST" ? route.abort() : route.continue()));
  const footer = page.locator("footer");
  await footer.getByRole("button", { name: "Настройки cookie" }).click();
  const alert = footer.getByRole("alert");
  await expect(alert).toBeVisible();

  const alertBox = await alert.evaluate((element) => {
    const { left, right } = element.getBoundingClientRect();
    return { left, right };
  });
  const boxes = await readFooter(page);

  const [about, privacy] = boxes.items;
  expectSameEdge(about.left, before.items[0].left);
  expectSameEdge(privacy.right, before.items[1].right);
  expectSameEdge(alertBox.left, about.left);
  expectSameEdge(alertBox.right, privacy.right);
  expectTwoColumns(boxes);
});

// implements FR-3 of responsive-header-and-layout-polish
test("at 900 px the footer items share one row at the right edge", CHANGE_TAG, async ({ page }) => {
  await openAt(page, ONE_ROW_WIDTH);

  const { column, items } = await readFooter(page);

  for (const item of items) expectSameEdge(item.top, items[0].top);
  expectSameEdge(items[items.length - 1].right, column.right);
});

// implements FR-3 of responsive-header-and-layout-polish
test("where the notice does not fit beside the columns, it stands above them", CHANGE_TAG, async ({ page }) => {
  await openAt(page, TIGHT_WIDTH);
  await typeNotice(page, LONG_NOTICE);

  const boxes = await readFooter(page);

  expectTwoColumns(boxes);
  expectNoticeAboveWithinColumn(boxes);
});

for (const width of LARGE_TEXT_TWO_COLUMN_WIDTHS) {
  // implements FR-3 of responsive-header-and-layout-polish
  test(`with large browser text at ${width} px the notice stands above the columns`, CHANGE_TAG, async ({ page }) => {
    const session = await page.context().newCDPSession(page);
    await session.send("Page.setFontSizes", { fontSizes: { standard: LARGE_TEXT_PX } });
    await openAt(page, width);

    const boxes = await readFooter(page);

    expectTwoColumns(boxes, LARGE_TEXT_PX);
    expectNoticeAboveWithinColumn(boxes);
  });
}
