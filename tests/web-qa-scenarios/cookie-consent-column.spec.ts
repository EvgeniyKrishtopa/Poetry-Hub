// pages: /
import { expect, test, type Page } from "@playwright/test";

import { consentPanel } from "./support/cookie-consent";
import { waitForHydration } from "./support/hydration";

const CHANGE_TAG = { tag: ["@responsive-header-and-layout-polish"] };
const PHONE = { width: 390, height: 844 };
const DESKTOP = { width: 1440, height: 900 };
const LARGE_TEXT_PX = 32;
/** How far apart two edges of one column may be. */
const EDGE_TOLERANCE_PX = 1;

interface Box {
  readonly left: number;
  readonly right: number;
  readonly top: number;
  readonly bottom: number;
  readonly width: number;
}

interface PanelBoxes {
  readonly column: Box;
  readonly text: Box;
  readonly link: Box;
  readonly answers: readonly Box[];
}

/** The panel's column content, its text, its link and its two answers, as the browser laid them out. */
async function readPanel(page: Page): Promise<PanelBoxes> {
  await page.goto("/");
  await waitForHydration(page);
  const panel = consentPanel(page);
  await expect(panel).toBeVisible();
  return panel.evaluate((section) => {
    function boxOf(element: Element) {
      const { left, right, top, bottom, width } = element.getBoundingClientRect();
      return { left, right, top, bottom, width };
    }
    const column = section.firstElementChild as HTMLElement;
    const outer = boxOf(column);
    const style = getComputedStyle(column);
    const left = outer.left + parseFloat(style.paddingLeft);
    const right = outer.right - parseFloat(style.paddingRight);
    const answers = [...section.querySelectorAll("button")].map(boxOf);
    return {
      column: { ...outer, left, right, width: right - left },
      text: boxOf(section.querySelector("p") as Element),
      link: boxOf(section.querySelector("a") as Element),
      answers,
    };
  });
}

function expectSameEdge(actual: number, expected: number): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
}

function expectStackedUnderLink({ column, link, answers }: PanelBoxes): void {
  const [first, second] = answers;
  expect(first.top).toBeGreaterThanOrEqual(link.bottom);
  expect(second.top).toBeGreaterThanOrEqual(first.bottom);
  expectSameEdge(first.left, column.left);
  expectSameEdge(second.left, column.left);
  expectSameEdge(first.width, second.width);
}

// implements FR-10 of responsive-header-and-layout-polish
test("on a wide screen the text spans the panel and the answers stand under it at the right", CHANGE_TAG, async ({ page }) => {
  await page.setViewportSize(DESKTOP);

  const { column, text, link, answers } = await readPanel(page);

  expectSameEdge(text.width, column.width);
  expect(link.width).toBeLessThan(column.width);
  const [first, second] = answers;
  expect(first.top).toBeGreaterThanOrEqual(link.bottom);
  expectSameEdge(second.top, first.top);
  expectSameEdge(second.right, column.right);
});

// implements FR-10 of responsive-header-and-layout-polish
test("on a phone the answers stand under the link, stacked and equally wide", CHANGE_TAG, async ({ page }) => {
  await page.setViewportSize(PHONE);

  const boxes = await readPanel(page);

  expectStackedUnderLink(boxes);
});

// implements FR-10 of responsive-header-and-layout-polish
test("with large browser text the answers stay stacked on a wide screen", CHANGE_TAG, async ({ page }) => {
  const session = await page.context().newCDPSession(page);
  await session.send("Page.setFontSizes", { fontSizes: { standard: LARGE_TEXT_PX } });
  await page.setViewportSize(DESKTOP);

  const boxes = await readPanel(page);

  expectStackedUnderLink(boxes);
});
