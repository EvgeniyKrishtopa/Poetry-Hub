// pages: /login, /account/poems, /account/poems/new, /account/poems/<new poem id>, /account/poems/collections/new, /account/poems/collections/<new collection id>, /account/poems/collections/<new collection id>/poems, /authors/10000000-0000-4000-8000-000000000002, /authors/10000000-0000-4000-8000-000000000002/collections/<new collection id>, /authors/10000000-0000-4000-8000-000000000002/poems/<new poem id>
import { expect, type Page, test } from "@playwright/test";

import { waitForHydration } from "./support/hydration";
import { expectNarrowCollectionRow, NARROW_VIEWPORT } from "./support/narrow-collection-row";
import { signIn } from "./support/sign-in";

/** `author2@example.test` in `supabase/seed.sql`: a public author. Other scenarios add works there too. */
const EMAIL = "author2@example.test";
const AUTHOR_PATH = "/authors/10000000-0000-4000-8000-000000000002";
const POEM_TEXT = "Строка для проверки публичного сборника.";
const NO_GENRE_LABEL = "Без жанра";
const TRAIL_NAME = "Навигационная цепочка";
const NOT_FOUND_HEADING = "Страница не найдена";
const WIDE_VIEWPORT = { width: 1280, height: 900 };
const RADIX = 36;
/** The two type roles: a collection's title is bold text, a poem's title keeps the display face. */
const TEXT_FACE = /^"?Noto Sans/;
const DISPLAY_FACE = /^"?Prata/;
const BOLD = "700";
/** The arrow is one icon, turned half a circle while the collection is open. */
const ARROW_DOWN = "none";
const ARROW_UP = "matrix(-1, 0, 0, -1, 0, 0)";

/** Adds a poem through /account/poems/new. */
async function createPoem(page: Page, title: string) {
  const main = page.getByRole("main");
  await page.goto("/account/poems/new");
  await waitForHydration(page);
  await main.getByRole("textbox", { name: "Название произведения" }).fill(title);
  await main.getByRole("textbox", { name: "Текст произведения" }).fill(POEM_TEXT);
  await main.getByLabel("Выберите жанр").selectOption(NO_GENRE_LABEL);
  await main.getByRole("button", { name: "Добавить произведение" }).click();
  await expect(page).toHaveURL(/\/account\/poems\/[0-9a-f-]{36}$/);
}

/** Deletes a poem from its page, reached through the list on /account/poems. */
async function deletePoem(page: Page, title: string) {
  const main = page.getByRole("main");
  await page.goto("/account/poems");
  await waitForHydration(page);
  await main.getByRole("link", { name: title }).click();
  await expect(main.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await waitForHydration(page);
  await main.getByRole("button", { name: "Удалить произведение" }).click();
  await page.getByRole("dialog", { name: "Удалить произведение?" }).getByRole("button", { name: "Удалить", exact: true }).click();
  await expect(main.getByRole("status").filter({ hasText: `Произведение «${title}» удалено.` })).toBeVisible();
}

/** Creates a collection with a description and ends on its owner page, whose address it returns. */
async function createCollection(page: Page, title: string, description: string): Promise<string> {
  const main = page.getByRole("main");
  await page.goto("/account/poems");
  await waitForHydration(page);
  await main.getByRole("link", { name: "Создать сборник произведений" }).click();
  await expect(main.getByRole("heading", { level: 1, name: "Создание сборника" })).toBeVisible();
  await waitForHydration(page);
  await main.getByRole("textbox", { name: "Название сборника" }).fill(title);
  await main.getByRole("textbox", { name: "Описание (необязательно)" }).fill(description);
  await main.getByRole("button", { name: "Создать сборник" }).click();
  await expect(page).toHaveURL(/\/account\/poems$/);
  await main.getByRole("link", { name: title }).click();
  await expect(page).toHaveURL(/\/account\/poems\/collections\/[0-9a-f-]{36}$/);
  return page.url();
}

/** Puts `poem` into the open owner collection through the poems page; ends on the collection page. */
async function addPoemToOpenCollection(page: Page, poem: string) {
  const main = page.getByRole("main");
  await waitForHydration(page);
  await main.getByRole("button", { name: "Произведения сборника" }).click();
  await expect(main.getByRole("heading", { level: 1, name: "Произведения сборника" })).toBeVisible();
  await waitForHydration(page);
  await main.getByRole("checkbox", { name: poem }).check();
  await main.getByRole("button", { name: "Сохранить выбранное" }).click();
  await expect(main.getByRole("status").filter({ hasText: "Произведения сборника сохранены." })).toBeVisible();
}

/** Deletes the open owner collection through its dialog; ends on /account/poems. */
async function deleteOpenCollection(page: Page, title: string) {
  const main = page.getByRole("main");
  await waitForHydration(page);
  await main.getByRole("button", { name: "Удалить сборник" }).click();
  await page.getByRole("dialog", { name: "Удалить сборник?" }).getByRole("button", { name: "Удалить", exact: true }).click();
  await expect(page).toHaveURL(/\/account\/poems$/);
  await expect(main.getByRole("status").filter({ hasText: `Сборник «${title}» удалён.` })).toBeVisible();
}

// Each run adds its own poem and collection and deletes both, so parallel repeats never touch each other's rows and
// author2 ends as seeded. Every run counts one poem create (100 per 30 days), one collection create (50 per 30 days),
// and one save (10 per minute); `npx supabase db reset` starts the counts over.
// implements FR-1, FR-2, FR-5, FR-6, FR-7 of public-collections: a guest sees an author's collection with its poem on
// the author page, opens the collection page by its link, reads the title, description and poem, sees the trail, and
// after the owner deletes the collection the guest's next load shows it gone and its address a 404.
// implements FR-2, FR-3, FR-5, NFR-4 of collapsible-collections-and-polish: the collection is closed with its count,
// opens by mouse and keyboard, stays open after Back and is closed again after a reload.
test(
  "a guest sees an author's collection and opens its page",
  { tag: ["@public-collections", "@collapsible-collections-and-polish"] },
  async ({ page, browser }) => {
    // Unique per run, so parallel repeats never find each other's rows; short, so a title fits a 320 px row.
    const runId = `${Date.now().toString(RADIX)}${test.info().repeatEachIndex}`;
    const poem = `QA стих сборника ${runId}`;
    const title = `QA публичный сборник ${runId}`;
    const description = `Описание сборника ${runId}`;

    await signIn(page, EMAIL);
    await createPoem(page, poem);
    const ownerCollectionUrl = await createCollection(page, title, description);
    const collectionId = ownerCollectionUrl.split("/").at(-1) ?? "";
    await addPoemToOpenCollection(page, poem);

    // A guest has no session: a context of its own.
    const guestContext = await browser.newContext();
    const guest = await guestContext.newPage();
    const guestMain = guest.getByRole("main");
    try {
      await guest.setViewportSize(WIDE_VIEWPORT);
      await guest.goto(AUTHOR_PATH);
      await waitForHydration(guest);
      await expect(guestMain.getByRole("heading", { level: 2, name: "Сборники произведений" })).toBeVisible();
      const titleLink = guestMain.getByRole("link", { name: title });
      const poemLink = guestMain.getByRole("link", { name: poem });
      const item = guestMain.getByRole("listitem").filter({ has: guest.getByRole("link", { name: title }) });
      const toggle = item.locator("summary");
      const arrow = toggle.locator("svg");
      const count = item.getByText("1 произведение", { exact: true });

      // Closed at first: the count and the named button, and the poem nowhere on the page.
      await expect(titleLink).toBeVisible();
      await expect(count).toBeVisible();
      await expect(toggle).toHaveText(`Произведения сборника «${title}»`);
      await expect(arrow).toHaveCSS("transform", ARROW_DOWN);
      await expect(poemLink).toHaveCount(0);

      // The keyboard: from the title to the button, Enter opens, the poem comes next, Space closes.
      await titleLink.focus();
      await guest.keyboard.press("Tab");
      await expect(toggle).toBeFocused();
      await guest.keyboard.press("Enter");
      await expect(poemLink).toBeVisible();
      await expect(arrow).toHaveCSS("transform", ARROW_UP);
      await guest.keyboard.press("Tab");
      await expect(poemLink).toBeFocused();
      await guest.keyboard.press("Shift+Tab");
      await guest.keyboard.press("Space");
      await expect(poemLink).toHaveCount(0);

      // The collected poem is listed once, under its collection, and not in the free-poem list.
      await toggle.click();
      await expect(poemLink).toHaveCount(1);
      await expect(item.getByRole("link", { name: poem })).toBeVisible();
      await expect(titleLink).toHaveCSS("font-family", TEXT_FACE);
      await expect(titleLink).toHaveCSS("font-weight", BOLD);
      await expect(poemLink).toHaveCSS("font-family", DISPLAY_FACE);

      await guest.setViewportSize(NARROW_VIEWPORT);
      await expectNarrowCollectionRow(guest, { item, title: titleLink, count, toggle });
      await guest.setViewportSize(WIDE_VIEWPORT);

      // Back from the poem finds the collection as the guest left it; a reload closes it.
      await poemLink.click();
      await expect(guestMain.getByRole("heading", { level: 1, name: poem })).toBeVisible();
      await guest.goBack();
      await expect(guest).toHaveURL(AUTHOR_PATH);
      await expect(poemLink).toBeVisible();
      await guest.reload();
      await expect(titleLink).toBeVisible();
      await expect(poemLink).toHaveCount(0);

      await titleLink.click();
      await expect(guest).toHaveURL(`${AUTHOR_PATH}/collections/${collectionId}`);
      await expect(guestMain.getByRole("heading", { level: 1, name: title })).toBeVisible();
      await expect(guestMain.getByText(description)).toBeVisible();
      await expect(guestMain.getByRole("link", { name: poem })).toBeVisible();
      // A reader gets no management control, the owner's address of the same collection being another page.
      await expect(guestMain.getByRole("button")).toHaveCount(0);

      const trail = guest.getByRole("navigation", { name: TRAIL_NAME });
      await expect(trail.getByText(title, { exact: true })).toHaveAttribute("aria-current", "page");

      await guestMain.getByRole("link", { name: poem }).click();
      await expect(guestMain.getByRole("heading", { level: 1, name: poem })).toBeVisible();

      // The owner deletes the collection; the guest's next loads follow at once.
      await page.goto(ownerCollectionUrl);
      await deleteOpenCollection(page, title);

      await guest.goto(`${AUTHOR_PATH}/collections/${collectionId}`);
      await expect(guestMain.getByRole("heading", { level: 1, name: NOT_FOUND_HEADING })).toBeVisible();
      await expect(guest.getByRole("navigation", { name: TRAIL_NAME })).toHaveCount(0);
      await guest.goto(AUTHOR_PATH);
      await expect(guestMain.getByRole("link", { name: title })).toHaveCount(0);
      // Freed by the delete, the poem is back in the free-poem list.
      await expect(guestMain.getByRole("link", { name: poem })).toHaveCount(1);
    } finally {
      await guestContext.close();
    }

    await deletePoem(page, poem);
  },
);
