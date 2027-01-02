// pages: /login, /account/poems/new, /account/poems/<new poem id>, /account/poems/collections/new, /account/poems/collections/<new collection id>, /account/poems/collections/<new collection id>/poems, /account/poems, /authors/10000000-0000-4000-8000-000000000003, /authors/10000000-0000-4000-8000-000000000003/collections/<new collection id>
import { expect, test } from "@playwright/test";

import { waitForHydration } from "./support/hydration";
import { dragWithMouse } from "./support/mouse-drag";
import {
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

/** `author3@example.test` in `supabase/seed.sql`: a public author; everything made here is deleted again. */
const EMAIL = "author3@example.test";
const AUTHOR_PATH = "/authors/10000000-0000-4000-8000-000000000003";
const POEM_TEXT = "Строка для проверки порядка в сборнике.";
const POEM_NAMES = ["первый", "второй", "третий"] as const;
/** The library ignores an arrow pressed within a few milliseconds of lifting. */
const LIFT_SETTLE_MS = 300;

// A real mouse drag works in viewport coordinates, so the whole list must be on screen.
test.use({ viewport: { width: 1280, height: 1000 } });

// Each run adds three poems and a collection and deletes all four. They count toward author3's 100 poems and 50
// collections in 30 days, and the two moves toward 30 a minute.
// implements FR-3, FR-6 of collapsible-collections-and-polish
test(
  "an author orders a collection's poems on its own page, and every other page follows",
  { tag: ["@collapsible-collections-and-polish"] },
  async ({ page, browser, baseURL }) => {
    // Unique per run, so parallel repeats never find each other's rows.
    const runId = `${Date.now()}-${test.info().repeatEachIndex}`;
    const title = `QA порядок ${runId}`;
    const made: OwnWork[] = [];
    let collection: OwnWork | null = null;
    await signIn(page, EMAIL);
    const main = page.getByRole("main");
    /** This run's poem titles: every page here lists them as links. */
    const runPoems = new RegExp(`^QA (${POEM_NAMES.join("|")}) ${runId}$`);

    try {
      for (const name of POEM_NAMES) {
        made.push(await createPoem(page, `QA ${name} ${runId}`, POEM_TEXT));
      }
      collection = await createCollection(page, title);
      await choosePoems(page, collection, made);
      const collectionPath = `/account/poems/collections/${collection.id}`;

      await page.goto(collectionPath);
      await waitForHydration(page);
      await expect(main.getByText("Сборник · 3 произведения", { exact: true })).toBeVisible();
      const poems = main.getByRole("link", { name: runPoems });
      await expect(poems).toHaveCount(POEM_NAMES.length);
      const [first = "", second = "", third = ""] = await poems.allTextContents();
      const handleOf = (poem: string) => main.getByRole("button", { name: `Переместить произведение «${poem}»` });

      // The mouse: the last poem goes above the first one.
      await expect(handleOf(third)).toBeEnabled();
      // The list hydrates after the body marker, and a drag before that moves nothing.
      await expect(async () => {
        await dragWithMouse(page, handleOf(third), handleOf(first));
        await expect(poems).toHaveText([third, first, second], { timeout: 1_500 });
      }).toPass({ timeout: RETRY_TOTAL_TIMEOUT_MS });
      await expect(main.locator('[aria-busy="true"]')).toHaveCount(0);
      await expect(main.getByRole("alert")).toHaveCount(0);
      await page.reload();
      await waitForHydration(page);
      await expect(poems).toHaveText([third, first, second]);

      // The keyboard: the last one goes one place up, is announced, and keeps the focus.
      const handle = handleOf(second);
      await expect(async () => {
        if ((await handle.getAttribute("aria-pressed")) !== "true") {
          await handle.focus();
          await page.keyboard.press("Space");
        }
        await expect(handle).toHaveAttribute("aria-pressed", "true", { timeout: 1_500 });
      }).toPass({ timeout: RETRY_TOTAL_TIMEOUT_MS });
      await page.waitForTimeout(LIFT_SETTLE_MS);
      await page.keyboard.press("ArrowUp");
      await expect(main.getByText(`«${second}» — позиция 2 из 3.`)).toBeAttached();
      await page.keyboard.press("Space");
      await expect(main.locator('[aria-busy="true"]')).toHaveCount(0);
      const newOrder = [third, second, first];
      await expect(poems).toHaveText(newOrder);
      await expect(handle).toBeFocused();

      // The author's board and the guest's two pages show the same order.
      await page.goto("/account/poems");
      await waitForHydration(page);
      await openOnBoard(page, title);
      await expect(main.getByRole("link", { name: runPoems })).toHaveText(newOrder);

      const guestContext = await browser.newContext({ baseURL });
      const guest = await guestContext.newPage();
      const guestPoems = guest.getByRole("main").getByRole("link", { name: runPoems });
      await guest.goto(`${AUTHOR_PATH}/collections/${collection.id}`);
      await expect(guestPoems).toHaveText(newOrder);
      await guest.goto(AUTHOR_PATH);
      await guest.getByText(`Произведения сборника «${title}»`).locator("..").click();
      await expect(guestPoems).toHaveText(newOrder);
      await guestContext.close();
    } finally {
      if (collection !== null) await deleteCollection(page, collection);
      for (const poem of made) await deletePoem(page, poem);
    }
  },
);
