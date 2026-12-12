// pages: /, /login, /authors
import { expect, test, type Locator, type Page } from "@playwright/test";

import { waitForHydration } from "./support/hydration";
import { signIn } from "./support/sign-in";

const CHANGE_TAG = { tag: ["@responsive-header-and-layout-polish"] };
const AUTHOR_EMAIL = "author5@example.test";
const PHONE = { width: 390, height: 844 };
const MIDDLE = { width: 896, height: 800 };
const DESKTOP = { width: 1440, height: 900 };
const VIEWPORTS = [PHONE, MIDDLE, DESKTOP] as const;
/** How far apart two edges of one column may be. */
const EDGE_TOLERANCE_PX = 1;
const COLUMN_PX = 896;
const FULL_PADDING_PX = 24;

interface Edges {
  readonly left: number;
  readonly right: number;
}

/** The edges of the element's own text, not of its padding box. */
function textEdges(item: Locator): Promise<Edges> {
  return item.evaluate((element) => {
    const range = document.createRange();
    range.selectNodeContents(element);
    const box = range.getBoundingClientRect();
    return { left: box.left, right: box.right };
  });
}

function boxEdges(item: Locator): Promise<Edges> {
  return item.evaluate((element) => {
    const box = element.getBoundingClientRect();
    return { left: box.left, right: box.right };
  });
}

function sidewaysOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

function expectSameEdge(actual: number, expected: number, name: string) {
  expect(Math.abs(actual - expected), name).toBeLessThanOrEqual(EDGE_TOLERANCE_PX);
}

async function open(page: Page, path: string, viewport: { width: number; height: number }) {
  await page.setViewportSize(viewport);
  await page.goto(path);
  await waitForHydration(page);
}

const wordmark = (page: Page) => page.getByRole("banner").getByRole("link", { name: "Поэтический Хаб" });
const trailStart = (page: Page) => page.getByRole("navigation", { name: "Навигационная цепочка" }).getByRole("link").first();
const footerStart = (page: Page) => page.getByRole("contentinfo").getByText("©");
const themeToggle = (page: Page) => page.getByRole("banner").getByRole("button", { name: "Тёмная тема" });

// implements FR-6 of responsive-header-and-layout-polish
test("the sign-in page keeps the column's left edge around a centred form", CHANGE_TAG, async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    await open(page, "/login", viewport);
    const main = page.getByRole("main");
    const mark = await textEdges(wordmark(page));
    const columnItems = {
      trail: await textEdges(trailStart(page)),
      cookieTitle: await textEdges(page.getByRole("heading", { name: /cookie/i })),
      footer: await textEdges(footerStart(page)),
    };
    const email = await boxEdges(main.getByLabel("Электронная почта"));
    const heading = await textEdges(main.getByRole("heading", { level: 1 }));
    const centred = {
      email,
      submit: await boxEdges(main.getByRole("button", { name: "Войти", exact: true })),
      signUpLine: await textEdges(main.getByText("Впервые здесь?")),
      google: await boxEdges(main.getByRole("button", { name: "Войти через Google" })),
      googleHint: await textEdges(main.getByText("Регистрировались через Google?")),
    };
    const pageCentre = await page.evaluate(() => document.documentElement.clientWidth / 2);

    for (const [name, edges] of Object.entries(columnItems)) expectSameEdge(edges.left, mark.left, `${name} at ${viewport.width}px`);
    for (const [name, edges] of Object.entries(centred)) {
      const centre = (edges.left + edges.right) / 2;
      expectSameEdge(centre, pageCentre, `${name} at ${viewport.width}px`);
    }
    expectSameEdge(heading.left, email.left, `heading at ${viewport.width}px`);
    if (viewport === DESKTOP) expect(mark.left).toBeCloseTo((pageCentre * 2 - COLUMN_PX) / 2 + FULL_PADDING_PX, 0);
    expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
  }
});

// implements FR-6 of responsive-header-and-layout-polish
test("the home page's bands share the header's and the footer's edges", CHANGE_TAG, async ({ page }) => {
  for (const viewport of VIEWPORTS) {
    await open(page, "/", viewport);
    const main = page.getByRole("main");
    const mark = await textEdges(wordmark(page));
    const aboutHeading = await textEdges(main.getByRole("heading", { level: 2, name: "О проекте" }));
    const aboutLink = await textEdges(main.getByRole("link", { name: "Подробнее о проекте" }));
    const footer = await textEdges(footerStart(page));
    const column = await boxEdges(main.getByRole("heading", { level: 2, name: "О проекте" }).locator(".."));

    expectSameEdge(aboutHeading.left, mark.left, `heading at ${viewport.width}px`);
    expectSameEdge(aboutLink.left, aboutHeading.left, `borderless link at ${viewport.width}px`);
    expectSameEdge(footer.left, mark.left, `footer at ${viewport.width}px`);
    expect(column.right - column.left).toBeLessThanOrEqual(COLUMN_PX);
    expect(await sidewaysOverflow(page)).toBeLessThanOrEqual(0);
    // Only the wide layout sets header and footer items against the right side; the cards' edges are pinned in home-sections.spec.ts.
    if (viewport !== DESKTOP) continue;
    // The theme button is the header's last item, and its own box, not an icon, sits on the edge.
    const headerLast = await boxEdges(themeToggle(page));
    const footerLast = await textEdges(page.getByRole("contentinfo").getByRole("button", { name: "Настройки cookie" }));
    const columnRight = column.right - FULL_PADDING_PX;
    expectSameEdge(headerLast.right, columnRight, "last header item");
    expectSameEdge(footerLast.right, columnRight, "last footer item");
  }
});

// implements FR-6 of responsive-header-and-layout-polish
test("a signed-in reader's header ends at the column's right edge", CHANGE_TAG, async ({ page }) => {
  await signIn(page, AUTHOR_EMAIL);
  await open(page, "/authors", DESKTOP);

  const toggle = await boxEdges(themeToggle(page));
  const mark = await textEdges(wordmark(page));
  const heading = await textEdges(page.getByRole("main").getByRole("heading", { level: 1 }));

  expectSameEdge(heading.left, mark.left, "heading");
  expectSameEdge(toggle.right, DESKTOP.width - mark.left, "theme button");
});

// implements FR-6 of responsive-header-and-layout-polish
test("the account actions stack on a phone with their text on the column's edge", CHANGE_TAG, async ({ page }) => {
  await signIn(page, AUTHOR_EMAIL);
  const main = page.getByRole("main");
  const publicPage = main.getByRole("link", { name: "Открыть публичную страницу" });
  const managePoems = main.getByRole("link", { name: "Управление произведениями" });
  const editProfile = main.getByRole("link", { name: "Редактировать профиль автора" });
  const links = [editProfile, publicPage, managePoems];
  const tops = () => Promise.all(links.map(async (link) => (await link.boundingBox())?.y ?? Number.NaN));

  await open(page, "/account", PHONE);
  const heading = await textEdges(main.getByRole("heading", { level: 1 }));
  expectSameEdge((await textEdges(publicPage)).left, heading.left, "public page link");
  expectSameEdge((await textEdges(managePoems)).left, heading.left, "poem management link");

  const [editTop, publicTop, manageTop] = await tops();
  expect(publicTop).toBeGreaterThan(editTop);
  expect(manageTop).toBeGreaterThan(publicTop);

  await open(page, "/account", MIDDLE);
  const [rowTop, ...otherTops] = await tops();
  for (const top of otherTops) expectSameEdge(top, rowTop, "one row at 896px");
});
