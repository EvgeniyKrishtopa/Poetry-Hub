// pages: /login, /account/poems/new, /account/poems/<new poem id>, /account/poems/collections/new, /account/poems/collections/<new collection id>, /account/poems/collections/<new collection id>/poems, /account/poems
import { expect, type Locator, test } from "@playwright/test";

import { waitForHydration } from "./support/hydration";
import { dragWithMouse } from "./support/mouse-drag";
import { expectNarrowCollectionRow, NARROW_VIEWPORT } from "./support/narrow-collection-row";
import {
  boardToggle,
  choosePoems,
  createCollection,
  createPoem,
  deleteCollection,
  deletePoem,
  openOnBoard,
  type OwnWork,
  RETRY_TOTAL_TIMEOUT_MS,
} from "./support/own-works";
import { signIn } from "./support/sign-in";

/** `author2@example.test` in `supabase/seed.sql`: a public author; everything made here is deleted again. */
const EMAIL = "author2@example.test";
const POEM_TEXT = "Строка для проверки закрытого сборника.";
const RADIX = 36;

// A real mouse drag works in viewport coordinates, so the handle and the collection must be on screen together.
const WIDE_VIEWPORT = { width: 1280, height: 1000 };

/**
 * The total the board names, and the poems it stands for: those of the closed collections and the free ones. Read
 * together from one page, because scenarios that run beside this one add poems to the same author.
 */
async function countPoems(main: Locator) {
  const total = await main.getByText(/^Всего произведений: \d+$/).innerText();
  const collectionCounts = await main.getByText(/^\d+ произведени[еяй]$/).allInnerTexts();
  const freePoems = await main.getByRole("button", { name: /^Переместить произведение / }).count();
  const collected = collectionCounts.reduce((sum, count) => sum + Number.parseInt(count, 10), 0);
  return { named: Number(total.replace(/\D/g, "")), shown: collected + freePoems };
}

// Each run adds two poems and a collection and deletes all three. They count toward author2's 100 poems and 50
// collections in 30 days, and the move toward 30 a minute.
// implements FR-3, FR-4 of collapsible-collections-and-polish
test(
  "a poem dropped on a closed collection goes first in it, and the collection stays closed",
  { tag: ["@collapsible-collections-and-polish"] },
  async ({ page }) => {
    // Unique per run, so parallel repeats never find each other's rows; short, so it fits a 320 px row.
    const runId = `${Date.now().toString(RADIX)}${test.info().repeatEachIndex}`;
    const title = `Зимние тетради ${runId}`;
    const made: OwnWork[] = [];
    let collection: OwnWork | null = null;
    await page.setViewportSize(WIDE_VIEWPORT);
    await signIn(page, EMAIL);
    const main = page.getByRole("main");

    try {
      const inside = await createPoem(page, `QA внутри ${runId}`, POEM_TEXT);
      made.push(inside);
      const free = await createPoem(page, `QA свободное ${runId}`, POEM_TEXT);
      made.push(free);
      collection = await createCollection(page, title);
      await choosePoems(page, collection, [inside]);

      // The collection is closed: its row with the count and the button, and no poem.
      await page.goto("/account/poems");
      await waitForHydration(page);
      const item = main.getByRole("listitem").filter({ has: page.getByRole("link", { name: title, exact: true }) });
      const toggle = boardToggle(page, title);
      const freeLink = main.getByRole("link", { name: free.title });
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(item.getByText("1 произведение", { exact: true })).toBeVisible();
      await expect(main.getByRole("link", { name: inside.title })).toHaveCount(0);
      const before = await countPoems(main);
      expect(before.named).toBe(before.shown);

      const handle = main.getByRole("button", { name: `Переместить произведение «${free.title}»` });
      await expect(handle).toBeEnabled();
      // The board hydrates after the body marker, and a drag before that moves nothing.
      await expect(async () => {
        await dragWithMouse(page, handle, item);
        await expect(item.getByText("2 произведения", { exact: true })).toBeVisible({ timeout: 1_500 });
      }).toPass({ timeout: RETRY_TOTAL_TIMEOUT_MS });

      // Stored: still closed, the poem out of sight but counted in the total, and focus on the button that opens it.
      await expect(main.locator('[aria-busy="true"]')).toHaveCount(0);
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await expect(freeLink).toHaveCount(0);
      const after = await countPoems(main);
      expect(after.named).toBe(after.shown);
      await expect(toggle).toBeFocused();

      // A full load closes every collection again and keeps the new place.
      await openOnBoard(page, title);
      await expect(item.getByRole("link")).toHaveText([title, free.title, inside.title]);
      await page.reload();
      await waitForHydration(page);
      await expect(toggle).toHaveAttribute("aria-expanded", "false");
      await openOnBoard(page, title);
      await expect(item.getByRole("link")).toHaveText([title, free.title, inside.title]);

      await page.setViewportSize(NARROW_VIEWPORT);
      await expectNarrowCollectionRow(page, {
        item,
        title: item.getByRole("link", { name: title, exact: true }),
        count: item.getByText("2 произведения", { exact: true }),
        toggle,
      });
    } finally {
      await page.setViewportSize(WIDE_VIEWPORT);
      if (collection !== null) await deleteCollection(page, collection);
      for (const poem of made) await deletePoem(page, poem);
    }
  },
);
