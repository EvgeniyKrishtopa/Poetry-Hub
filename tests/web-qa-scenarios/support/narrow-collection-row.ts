import { expect, type Locator, type Page } from "@playwright/test";

export const NARROW_VIEWPORT = { width: 320, height: 800 };
/** Browsers place boxes on fractions of a pixel, and a line of text and a button round differently. */
const TOLERANCE_PX = 2;

interface CollectionRow {
  /** The whole item, which may have a padding of its own. */
  readonly item: Locator;
  readonly title: Locator;
  readonly count: Locator;
  readonly toggle: Locator;
}

/** The words of a text that stand on two lines: each was broken in the middle. */
function findBrokenWords(element: Element): string[] {
  const walker = document.createTreeWalker(element, NodeFilter.SHOW_TEXT);
  const broken: string[] = [];
  for (let node = walker.nextNode(); node !== null; node = walker.nextNode()) {
    for (const word of (node.textContent ?? "").matchAll(/\S+/g)) {
      const range = document.createRange();
      range.setStart(node, word.index);
      range.setEnd(node, word.index + word[0].length);
      const lineTops = new Set([...range.getClientRects()].map((line) => Math.round(line.top)));
      if (lineTops.size > 1) broken.push(word[0]);
    }
  }
  return broken;
}

/** Where the item's content ends on the right, inside its padding. */
function contentRight(element: Element): number {
  const box = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  return box.right - Number.parseFloat(style.paddingRight);
}

/** The middle of the text's first line. */
function firstLineMiddle(element: Element): number {
  const range = document.createRange();
  range.selectNodeContents(element);
  const [firstLine] = range.getClientRects();
  if (firstLine === undefined) throw new Error("the title has no text");
  return firstLine.top + firstLine.height / 2;
}

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("the element is not on screen");
  return box;
}

/** At 320 px the count stands under the title, the button stays at the right end of the title's first line. */
export async function expectNarrowCollectionRow(page: Page, row: CollectionRow): Promise<void> {
  const { item, title, count, toggle } = row;
  const titleBox = await boxOf(title);
  const countBox = await boxOf(count);
  const toggleBox = await boxOf(toggle);
  const titleLineMiddle = await title.evaluate(firstLineMiddle);
  const toggleMiddle = toggleBox.y + toggleBox.height / 2;
  const toggleRight = toggleBox.x + toggleBox.width;
  const rowRight = await item.evaluate(contentRight);

  expect(countBox.y).toBeGreaterThanOrEqual(titleBox.y + titleBox.height);
  expect(toggleBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width);
  expect(Math.abs(toggleRight - rowRight)).toBeLessThanOrEqual(TOLERANCE_PX);
  expect(Math.abs(toggleMiddle - titleLineMiddle)).toBeLessThanOrEqual(TOLERANCE_PX);
  expect(await title.evaluate(findBrokenWords)).toEqual([]);

  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(NARROW_VIEWPORT.width);
}
