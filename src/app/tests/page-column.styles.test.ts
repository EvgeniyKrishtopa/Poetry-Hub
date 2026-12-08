// @vitest-environment node
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";

import { describe, expect, it } from "vitest";

const SOURCE_DIR = "src";
const APP_DIR = "src/app";
const SOURCE_FILE = /\.tsx?$/;
const TEST_FOLDER = /\/tests\//;
const PAGE_FILE = /(^|\/)(page|loading|not-found)\.tsx$/;
const MAIN_CLASS = /<main[^>]*className="([^"]*)"/;
const COLUMN_CLASSES = ["mx-auto", "w-full", "max-w-measure-text", "px-page-x", "py-page-y"];
/** The column's older spellings: its width in rem, the second wide column, and the fixed paddings and gaps. */
const FIXED_COLUMN_VALUE = /(?<![\w-])(max-w-4xl|max-w-measure-wide|px-6|py-16|gap(-[xy])?-(6|8)|mt-6|pt-6)(?![\w-])/;
/** Every page, loading and error screen that draws its own main, the full-width home page aside. A new one raises it. */
const PAGES_WITH_MAIN = 25;

const OTHER_COLUMN_FILES = [
  "src/shared/ui/ErrorScreen/ErrorScreen.tsx",
  "src/features/auth/components/AuthNotice/AuthNotice.tsx",
  "src/features/breadcrumbs/components/BreadcrumbsView/BreadcrumbsView.tsx",
  "src/features/breadcrumbs/components/BreadcrumbsPlaceholder/BreadcrumbsPlaceholder.tsx",
  "src/features/home/components/HomeHero/HomeHero.tsx",
  "src/features/home/components/HomeSection/HomeSection.tsx",
  "src/features/site-header/components/HeaderMenu/HeaderMenu.tsx",
];

/** The column's users that draw it in their CSS Module. */
const COLUMN_STYLESHEETS = [
  "src/features/cookie-consent/components/CookieConsentPanel/CookieConsentPanel.module.css",
  "src/features/site-footer/components/SiteFooter/SiteFooter.module.css",
];

const allFiles = readdirSync(SOURCE_DIR, { recursive: true, encoding: "utf8" });
const sources = allFiles
  .map((path) => join(SOURCE_DIR, path))
  .filter((path) => SOURCE_FILE.test(path) && !TEST_FOLDER.test(path));
const pages = sources.filter((path) => path.startsWith(APP_DIR) && PAGE_FILE.test(path));
/** The home page's main spans the viewport: its hero and bands draw the column themselves. */
const FULL_WIDTH_PAGE = "src/app/(public)/page.tsx";
const pagesWithMain = pages.filter((path) => path !== FULL_WIDTH_PAGE && drawsMain(path));

function read(path: string): string {
  return readFileSync(path, "utf8");
}

function drawsMain(path: string): boolean {
  const source = read(path);
  return MAIN_CLASS.test(source);
}

function mainClasses(path: string): string[] {
  const source = read(path);
  const match = source.match(MAIN_CLASS);
  return match ? match[1].split(" ") : [];
}

describe("one page column", () => {
  it("finds the pages that draw a main landmark", () => {
    expect(pagesWithMain).toHaveLength(PAGES_WITH_MAIN);
  });

  // implements FR-6 and NFR-2 of responsive-header-and-layout-polish
  it.each(pagesWithMain)("%s draws its main as the shared column", (path) => {
    expect(mainClasses(path)).toEqual(expect.arrayContaining(COLUMN_CLASSES));
  });

  // implements FR-6 and NFR-2 of responsive-header-and-layout-polish
  it.each(OTHER_COLUMN_FILES)("%s takes the column's width and side padding from the shared tokens", (path) => {
    const source = read(path);

    expect(source).toContain("max-w-measure-text");
    expect(source).toContain("px-page-x");
  });

  // implements FR-6 and NFR-2 of responsive-header-and-layout-polish
  it.each(COLUMN_STYLESHEETS)("%s takes the column's width and side padding from the shared tokens", (path) => {
    const stylesheet = read(path);

    expect(stylesheet).toContain("max-width: var(--measure-text);");
    expect(stylesheet).toContain("padding: var(--spacing-stack) var(--spacing-page-x);");
  });

  // implements NFR-2 of responsive-header-and-layout-polish
  it("writes no fixed column width, page padding or 24/32 px gap in any source", () => {
    const offenders = sources.filter((path) => {
      const source = read(path);
      return FIXED_COLUMN_VALUE.test(source);
    });

    expect(offenders).toEqual([]);
  });
});
