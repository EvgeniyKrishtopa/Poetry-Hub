// pages: /login, /account/poems/new, /account/poems/<new poem id>, /account/poems
import { expect, test, type Page } from "@playwright/test";

import { waitForHydration } from "./support/hydration";
import { signIn } from "./support/sign-in";

/** `author1@example.test` in `supabase/seed.sql`: a public author with no seeded poems. */
const EMAIL = "author1@example.test";
const POEM_TEXT = "Строка для проверки переноса.";
const NO_GENRE_LABEL = "Без жанра";
const PHONE_VIEWPORT = { width: 320, height: 800 };
/** The longest title the database accepts. */
const TITLE_LENGTH = 80;
const LONG_WORD = "Переосвидетельствование";

test.use({ viewport: PHONE_VIEWPORT });

function sidewaysScroll(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

// Each run creates the poem it deletes. Every create counts toward author1's 100-per-30-days limit (ADR 0010);
// `npx supabase db reset` starts the count over.
// implements FR-3 of pre-deploy-bug-fixes: only a real layout shows that a long word wraps.
test("a title of one long word does not scroll the owner's pages sideways on a phone", { tag: ["@pre-deploy-bug-fixes"] }, async ({ page }) => {
  // Unique per run and still one word, so parallel repeats never find each other's poem.
  const unique = `${Date.now()}${test.info().repeatEachIndex}`;
  const title = `${unique}${LONG_WORD.repeat(4)}`.slice(0, TITLE_LENGTH);
  await signIn(page, EMAIL);

  await page.goto("/account/poems/new");
  await waitForHydration(page);
  const main = page.getByRole("main");
  await main.getByRole("textbox", { name: "Название произведения" }).fill(title);
  await main.getByRole("textbox", { name: "Текст произведения" }).fill(POEM_TEXT);
  await main.getByLabel("Выберите жанр").selectOption(NO_GENRE_LABEL);
  await main.getByRole("button", { name: "Добавить произведение" }).click();
  await expect(page).toHaveURL(/\/account\/poems\/[0-9a-f-]{36}$/);
  await expect(main.getByRole("heading", { level: 1, name: title })).toBeVisible();
  await expect.poll(() => sidewaysScroll(page)).toBe(0);

  await page.goto("/account/poems");
  await waitForHydration(page);
  await expect(main.getByRole("link", { name: title })).toBeVisible();
  await expect.poll(() => sidewaysScroll(page)).toBe(0);

  await main.getByRole("link", { name: title }).click();
  await main.getByRole("button", { name: "Удалить произведение" }).click();
  const dialog = page.getByRole("dialog", { name: "Удалить произведение?" });
  await expect(dialog).toBeVisible();
  await expect.poll(() => sidewaysScroll(page)).toBe(0);
  await dialog.getByRole("button", { name: "Удалить", exact: true }).click();
  await expect(page).toHaveURL(/\/account\/poems$/);
});
