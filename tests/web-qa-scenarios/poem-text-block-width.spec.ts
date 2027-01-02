// pages: /login, /account/poems/new, /account/poems/<new poem id>, /authors/10000000-0000-4000-8000-000000000003/poems/<new poem id>, /account/poems
import { expect, type Locator, type Page, test } from "@playwright/test";

import { waitForHydration } from "./support/hydration";
import { NARROW_VIEWPORT } from "./support/narrow-collection-row";
import { createPoem, deletePoem, type OwnWork, RETRY_TOTAL_TIMEOUT_MS } from "./support/own-works";
import { signIn } from "./support/sign-in";

/** `author3@example.test` in `supabase/seed.sql`: a public author; the poems made here are deleted again. */
const EMAIL = "author3@example.test";
const AUTHOR_PATH = "/authors/10000000-0000-4000-8000-000000000003";

const WIDE_VIEWPORT = { width: 1440, height: 900 };
/** Browsers place text on fractions of a pixel. */
const TOLERANCE_PX = 1;

/** Shorter than the page's column at 1440 px and longer than it at 320 px; the epigraph is shorter than the lines. */
const SHORT_LINES = {
  text: "> Из старой тетради\n\nСнег ложится на пустые скамейки старого парка,\nи фонари качаются.\n\n* * *\n\nТихо.",
  stanzaLines: 3,
} as const;
/** Every line of the stanzas is shorter than the epigraph. */
const WIDE_EPIGRAPH_TEXT = "> Из писем, которые так и не были отправлены\n\nСнег.\nФонари.\n\n* * *\n\nТихо.";

interface Span {
  readonly left: number;
  readonly right: number;
}

interface TextBlock {
  /** The room the block stands in, without its padding. */
  readonly column: Span;
  readonly block: Span;
  /** From the left end of the stanzas' lines to the right end of the widest one. */
  readonly lines: Span;
  readonly epigraph: Span;
  readonly separatorMiddle: number;
  readonly lineCount: number;
}

const middleOf = ({ left, right }: Span) => (left + right) / 2;
const widthOf = ({ left, right }: Span) => right - left;

/** Measures the text itself, not its boxes: a paragraph's box is as wide as the block whatever it holds. */
function measureTextBlock(block: Element): TextBlock {
  function linesOf(paragraphs: readonly Element[]) {
    return paragraphs.flatMap((paragraph) => {
      const range = document.createRange();
      range.selectNodeContents(paragraph);
      return [...range.getClientRects()].filter((line) => line.width > 0);
    });
  }
  function spanOf(rects: readonly DOMRect[]) {
    return { left: Math.min(...rects.map((rect) => rect.left)), right: Math.max(...rects.map((rect) => rect.right)) };
  }

  const parent = block.parentElement;
  const separator = block.querySelector("hr");
  if (parent === null || separator === null) throw new Error("the poem has no column or no separator");
  const parentBox = parent.getBoundingClientRect();
  const { paddingLeft, paddingRight, borderLeftWidth, borderRightWidth } = getComputedStyle(parent);
  const separatorBox = separator.getBoundingClientRect();
  const stanzaLines = linesOf([...block.querySelectorAll(":scope > p")]);

  return {
    column: {
      left: parentBox.left + parseFloat(paddingLeft) + parseFloat(borderLeftWidth),
      right: parentBox.right - parseFloat(paddingRight) - parseFloat(borderRightWidth),
    },
    block: spanOf([block.getBoundingClientRect()]),
    lines: spanOf(stanzaLines),
    epigraph: spanOf(linesOf([...block.querySelectorAll("blockquote p")])),
    separatorMiddle: (separatorBox.left + separatorBox.right) / 2,
    lineCount: new Set(stanzaLines.map((line) => Math.round(line.top))).size,
  };
}

/** The element that holds the whole poem: the epigraph's parent. */
async function measurePoem(scope: Locator): Promise<TextBlock> {
  const block = scope.locator("blockquote").locator("..");
  await expect(block).toBeVisible();
  return block.evaluate(measureTextBlock);
}

function expectClose(actual: number, expected: number): void {
  expect(Math.abs(actual - expected)).toBeLessThanOrEqual(TOLERANCE_PX);
}

/** Short lines: the epigraph ends where the widest line ends, and the separator stands over that line's middle. */
function expectFollowsWidestLine(poem: TextBlock): void {
  expectClose(poem.lines.left, poem.column.left);
  expectClose(poem.epigraph.right, poem.lines.right);
  expectClose(poem.separatorMiddle, middleOf(poem.lines));
  expect(widthOf(poem.block)).toBeLessThan(widthOf(poem.column));
}

/** A wide epigraph sets the width itself: it starts at the column's edge, and the separator stands under its middle. */
function expectFollowsEpigraph(poem: TextBlock): void {
  expectClose(poem.epigraph.left, poem.column.left);
  expectClose(poem.separatorMiddle, middleOf(poem.epigraph));
  expect(widthOf(poem.lines)).toBeLessThan(widthOf(poem.epigraph));
}

/** Writes the text into the add form and measures it in the preview; ends on the editor's own tab. */
async function measurePreview(page: Page, text: string): Promise<TextBlock> {
  const main = page.getByRole("main");
  const textField = main.getByRole("textbox", { name: "Текст произведения" });
  const preview = main.getByRole("tab", { name: "Просмотр" });
  const panel = main.getByRole("tabpanel");
  // The form hydrates after the body marker, so a fill or a press before that is lost.
  await expect(async () => {
    await main.getByRole("tab", { name: "Редактор" }).click();
    await textField.fill(text);
    await preview.click();
    await expect(panel.locator("blockquote")).toBeVisible({ timeout: 1_500 });
  }).toPass({ timeout: RETRY_TOTAL_TIMEOUT_MS });
  const poem = await measurePoem(panel);
  await main.getByRole("tab", { name: "Редактор" }).click();
  return poem;
}

// Each run adds two poems and deletes both; each counts toward author3's 100 poems in 30 days.
// implements FR-1 of collapsible-collections-and-polish
test(
  "the epigraph and the separator keep to the width of the poem",
  { tag: ["@collapsible-collections-and-polish"] },
  async ({ page }) => {
    // Unique per run, so parallel repeats never find each other's rows.
    const runId = `${Date.now()}-${test.info().repeatEachIndex}`;
    const main = page.getByRole("main");
    const made: OwnWork[] = [];
    await page.setViewportSize(WIDE_VIEWPORT);
    await signIn(page, EMAIL);

    try {
      await page.goto("/account/poems/new");
      await waitForHydration(page);
      expectFollowsWidestLine(await measurePreview(page, SHORT_LINES.text));
      expectFollowsEpigraph(await measurePreview(page, WIDE_EPIGRAPH_TEXT));

      const shortLines = await createPoem(page, `QA строки ${runId}`, SHORT_LINES.text);
      made.push(shortLines);
      expectFollowsWidestLine(await measurePoem(main));

      await page.goto(`${AUTHOR_PATH}/poems/${shortLines.id}`);
      const atWide = await measurePoem(main);
      expectFollowsWidestLine(atWide);
      expect(atWide.lineCount).toBe(SHORT_LINES.stanzaLines);

      // The same first line is longer than the column here: it wraps, and the page does not scroll sideways.
      await page.setViewportSize(NARROW_VIEWPORT);
      const atNarrow = await measurePoem(main);
      expect(atNarrow.lineCount).toBeGreaterThan(SHORT_LINES.stanzaLines);
      expectClose(widthOf(atNarrow.block), widthOf(atNarrow.column));
      const pageWidth = await page.evaluate(() => document.documentElement.scrollWidth);
      expect(pageWidth).toBeLessThanOrEqual(NARROW_VIEWPORT.width);

      await page.setViewportSize(WIDE_VIEWPORT);
      const wideEpigraph = await createPoem(page, `QA эпиграф ${runId}`, WIDE_EPIGRAPH_TEXT);
      made.push(wideEpigraph);
      await page.goto(`${AUTHOR_PATH}/poems/${wideEpigraph.id}`);
      expectFollowsEpigraph(await measurePoem(main));
    } finally {
      for (const poem of made) await deletePoem(page, poem);
    }
  },
);
