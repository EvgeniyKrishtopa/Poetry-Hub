import { expect, type Locator, type Page } from "@playwright/test";

export const NARROW_VIEWPORT = { width: 320, height: 800 };

interface CollectionRow {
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

async function boxOf(locator: Locator) {
  const box = await locator.boundingBox();
  if (box === null) throw new Error("the element is not on screen");
  return box;
}

/** At 320 px the count stands under the title, the button stays at the right end of the title's first line. */
export async function expectNarrowCollectionRow(page: Page, { title, count, toggle }: CollectionRow): Promise<void> {
  const titleBox = await boxOf(title);
  const countBox = await boxOf(count);
  const toggleBox = await boxOf(toggle);

  expect(countBox.y).toBeGreaterThanOrEqual(titleBox.y + titleBox.height);
  expect(toggleBox.x).toBeGreaterThanOrEqual(titleBox.x + titleBox.width);
  expect(toggleBox.y).toBeLessThan(titleBox.y + titleBox.height);
  expect(await title.evaluate(findBrokenWords)).toEqual([]);

  const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(pageWidth).toBeLessThanOrEqual(NARROW_VIEWPORT.width);
}
