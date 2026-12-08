// pages: /about
import { expect, test, type Page } from "@playwright/test";

import { waitForHydration } from "./support/hydration";

const CHANGE_TAG = { tag: ["@responsive-header-and-layout-polish"] };
const PAGE_HEIGHT = 900;
const PHONE_WIDTH = 390;
const TWO_COLUMN_WIDTHS = [420, 600, 899];
const ONE_ROW_WIDTH = 900;
const TIGHT_WIDTH = 600;
/** The notice from 2027 on, typed into the page: the footer's year comes from the server's cache. */
const LONG_NOTICE = "© 2026–2027 Поэтический Хаб";
const LARGE_TEXT_PX = 32;
const LARGE_TEXT_TWO_COLUMN_WIDTH = 840;
const ROW_GAP_PX = 16;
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
  readonly sidewaysScroll: number;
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
    const root = document.documentElement;
    return {
      column,
      notice: boxOf(footer.querySelector("p") as Element),
      items,
      sidewaysScroll: root.scrollWidth - root.clientWidth,
    };
  });
}

function expectSameEdge(actual: number, expected: number): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
}

function expectTwoColumns({ items }: FooterBoxes): void {
  const [about, privacy, contact, settings] = items;
  expectSameEdge(privacy.top, about.top);
  expectSameEdge(settings.top, contact.top);
  expectSameEdge(contact.left, about.left);
  expectSameEdge(settings.left, privacy.left);
  expectSameEdge(contact.top - about.bottom, ROW_GAP_PX);
}

function expectNoticeAboveWithinColumn({ column, notice, items, sidewaysScroll }: FooterBoxes): void {
  expect(items[0].top).toBeGreaterThanOrEqual(notice.bottom);
  expectSameEdge(items[0].left, column.left);
  expectSameEdge(notice.left, column.left);
  for (const item of items) expect(item.right).toBeLessThanOrEqual(column.right + EDGE_TOLERANCE_PX);
  expect(sidewaysScroll).toBe(0);
}

// implements FR-3 of responsive-header-and-layout-polish
test("on a phone the four footer items stand in one column", CHANGE_TAG, async ({ page }) => {
  await openAt(page, PHONE_WIDTH);

  const { items } = await readFooter(page);

  for (const [index, item] of items.entries()) {
    expectSameEdge(item.left, items[0].left);
    if (index > 0) expect(item.top).toBeGreaterThanOrEqual(items[index - 1].bottom);
  }
});

for (const width of TWO_COLUMN_WIDTHS) {
  // implements FR-3 of responsive-header-and-layout-polish
  test(`at ${width} px the footer items stand in two columns, 16 px apart`, CHANGE_TAG, async ({ page }) => {
    await openAt(page, width);

    const boxes = await readFooter(page);

    expectTwoColumns(boxes);
    expect(boxes.sidewaysScroll).toBe(0);
  });
}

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
  await page.locator("footer p").first().evaluate((notice, text) => (notice.textContent = text), LONG_NOTICE);

  const boxes = await readFooter(page);

  expectTwoColumns(boxes);
  expectNoticeAboveWithinColumn(boxes);
});

// implements FR-3 of responsive-header-and-layout-polish
test("with large browser text the notice stands above the columns without sideways scroll", CHANGE_TAG, async ({ page }) => {
  const session = await page.context().newCDPSession(page);
  await session.send("Page.setFontSizes", { fontSizes: { standard: LARGE_TEXT_PX } });
  await openAt(page, LARGE_TEXT_TWO_COLUMN_WIDTH);

  const boxes = await readFooter(page);

  expectNoticeAboveWithinColumn(boxes);
});
