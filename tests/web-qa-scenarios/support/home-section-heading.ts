import type { Locator, Page } from "@playwright/test";

/**
 * The heading of the home page section that holds the given link. The link's label is fixed in code, while the about
 * and closing headings are edited in Contentful, so a scenario must not look for those two by their text.
 */
export function homeSectionHeading(page: Page, linkName: string): Locator {
  const link = page.getByRole("link", { name: linkName });
  const section = page.getByRole("main").locator("section").filter({ has: link });
  return section.getByRole("heading", { level: 2 });
}
