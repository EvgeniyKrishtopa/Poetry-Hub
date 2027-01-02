import { expect, type Page } from "@playwright/test";

import { waitForHydration } from "./hydration";

const NO_GENRE_LABEL = "Без жанра";
const SAVED_POEMS_NOTICE = "Произведения сборника сохранены.";
const OWN_POEM_URL = /\/account\/poems\/[0-9a-f-]{36}$/;
const OWN_COLLECTION_URL = /\/account\/poems\/collections\/[0-9a-f-]{36}$/;
const BOARD_URL = /\/account\/poems$/;
/** How long one press may take to open a collection before it is tried again: the board hydrates after the body marker. */
const OPEN_ATTEMPT_TIMEOUT_MS = 1_500;
/** How long a repeated step may take in all: a step that never works must leave time to delete what the run made. */
export const RETRY_TOTAL_TIMEOUT_MS = 8_000;

/** A poem or a collection a scenario made, with what it needs to find and delete it. */
export interface OwnWork {
  readonly id: string;
  readonly title: string;
}

function lastPathSegment(url: string): string {
  return new URL(url).pathname.split("/").at(-1) ?? "";
}

/** Adds a poem through /account/poems/new. */
export async function createPoem(page: Page, title: string, text: string): Promise<OwnWork> {
  const main = page.getByRole("main");
  await page.goto("/account/poems/new");
  await waitForHydration(page);
  await main.getByRole("textbox", { name: "Название произведения" }).fill(title);
  await main.getByRole("textbox", { name: "Текст произведения" }).fill(text);
  await main.getByLabel("Выберите жанр").selectOption(NO_GENRE_LABEL);
  await main.getByRole("button", { name: "Добавить произведение" }).click();
  await expect(page).toHaveURL(OWN_POEM_URL);
  return { id: lastPathSegment(page.url()), title };
}

/** Deletes a poem from its own page. */
export async function deletePoem(page: Page, poem: OwnWork): Promise<void> {
  const main = page.getByRole("main");
  await page.goto(`/account/poems/${poem.id}`);
  await waitForHydration(page);
  await main.getByRole("button", { name: "Удалить произведение" }).click();
  const dialog = page.getByRole("dialog", { name: "Удалить произведение?" });
  await dialog.getByRole("button", { name: "Удалить", exact: true }).click();
  await expect(main.getByRole("status").filter({ hasText: `Произведение «${poem.title}» удалено.` })).toBeVisible();
}

/** Creates an empty collection and ends on its own page. */
export async function createCollection(page: Page, title: string): Promise<OwnWork> {
  const main = page.getByRole("main");
  await page.goto("/account/poems/collections/new");
  await waitForHydration(page);
  await main.getByRole("textbox", { name: "Название сборника" }).fill(title);
  await main.getByRole("button", { name: "Создать сборник" }).click();
  await expect(page).toHaveURL(BOARD_URL);
  await main.getByRole("link", { name: title }).click();
  await expect(page).toHaveURL(OWN_COLLECTION_URL);
  return { id: lastPathSegment(page.url()), title };
}

/** Puts `poems` in an empty collection and ends on the page where they were chosen. */
export async function choosePoems(page: Page, collection: OwnWork, poems: readonly OwnWork[]): Promise<void> {
  const main = page.getByRole("main");
  await page.goto(`/account/poems/collections/${collection.id}/poems`);
  await waitForHydration(page);
  for (const poem of poems) {
    await main.getByRole("checkbox", { name: poem.title }).check();
  }
  await main.getByRole("button", { name: "Сохранить выбранное" }).click();
  await expect(main.getByRole("status").filter({ hasText: SAVED_POEMS_NOTICE })).toBeVisible();
}

/** Deletes a collection from its own page; its poems become free. */
export async function deleteCollection(page: Page, collection: OwnWork): Promise<void> {
  const main = page.getByRole("main");
  await page.goto(`/account/poems/collections/${collection.id}`);
  await waitForHydration(page);
  await main.getByRole("button", { name: "Удалить сборник" }).click();
  const dialog = page.getByRole("dialog", { name: "Удалить сборник?" });
  await dialog.getByRole("button", { name: "Удалить", exact: true }).click();
  await expect(page).toHaveURL(BOARD_URL);
  await expect(main.getByRole("status").filter({ hasText: `Сборник «${collection.title}» удалён.` })).toBeVisible();
}

/** The button that opens and closes a collection on /account/poems. */
export function boardToggle(page: Page, collectionTitle: string) {
  return page.getByRole("main").getByRole("button", { name: `Произведения сборника «${collectionTitle}»` });
}

/** Opens a collection on /account/poems; one that is open already stays open. */
export async function openOnBoard(page: Page, collectionTitle: string): Promise<void> {
  const toggle = boardToggle(page, collectionTitle);
  await expect(async () => {
    const isOpen = (await toggle.getAttribute("aria-expanded")) === "true";
    if (!isOpen) await toggle.click();
    await expect(toggle).toHaveAttribute("aria-expanded", "true", { timeout: OPEN_ATTEMPT_TIMEOUT_MS });
  }).toPass({ timeout: RETRY_TOTAL_TIMEOUT_MS });
}
