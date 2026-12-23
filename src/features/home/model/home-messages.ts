// The home page's own copy. The section headings, the button labels and the about link are fixed copy; the about and join
// headings and texts are the fallback for a Contentful greeting that does not load (design D7).

export const HERO_COPY = {
  readWorks: "Читать произведения",
} as const;

export const SECTION_HEADINGS = {
  featuredWorks: "Избранные произведения",
  authors: "Авторы проекта",
  latestWorks: "Последние публикации",
} as const;

export const ABOUT_COPY = {
  heading: "О проекте",
  text: "Поэтический Хаб — место, где поэзия находит читателя. Мы собираем стихи современных авторов, чтобы их было удобно читать. Здесь ценят живое слово, уважение к автору и внимательное чтение.",
  link: "Подробнее о проекте",
} as const;

export const JOIN_COPY = {
  heading: "Станьте частью Поэтического Хаба",
  text: "Публикуйте свои стихи, находите читателей и собирайте произведения в сборники.",
  button: "Присоединиться к проекту",
} as const;

/** The accessible name of a work card's link: the title, then the author (FR-2, NFR-5). */
export function formatWorkLinkName(title: string, authorName: string): string {
  return `${title}, ${authorName}`;
}
