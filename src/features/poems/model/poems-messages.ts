// Every string of the proposal's UI copy table, verbatim and in Russian (NFR-7).

/** The heading of the author page's poems section. */
export const POEMS_PAGE_TITLE = "Произведения";

/** Shown in the author page's poems section when the author has no poems. */
export const NO_POEMS_TEXT = "У автора пока ещё нет публикаций.";

/** Shown in the author page's poems section when the poems can't be read (add-poem-creation FR-11). */
export const POEMS_UNAVAILABLE_TEXT = "Произведения сейчас недоступны.";

/** The line above the author page's lists: the number of all the author's poems, in collections and free. */
export function formatAuthorPoemsTotal(count: number): string {
  return `Всего произведений: ${count}`;
}

/**
 * Announced to screen readers while a poem page's skeleton shows; the same text as the root
 * `loading.tsx`. Not in the copy table: added with the poem pages (user decision, 2026-10-24).
 */
export const POEMS_LOADING_LABEL = "Загрузка…";

/**
 * The poem page's meta description when its text leaves nothing after cleaning (seo-metadata FR-2): one sentence
 * that names the poem and its author. The author's name stays in its dictionary form, since Russian declension
 * can't be derived from it.
 */
export function getPoemFallbackDescription(title: string, authorName: string): string {
  return `Стихотворение «${title}», автор — ${authorName}. Читайте на Поэтическом Хабе.`;
}

/** The poem page's title: the poem, then its author (seo-metadata FR-1). */
export function getPoemPageTitle(title: string, authorName: string): string {
  return `${title} — ${authorName}`;
}

/** The poem page illustration's alt text. */
export function getIllustrationAlt(title: string): string {
  return `Иллюстрация: ${title}`;
}

/** The poem page footer's genre line. */
export function formatGenreLine(genre: string): string {
  return `Жанр: ${genre}`;
}
