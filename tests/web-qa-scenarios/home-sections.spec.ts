// pages: /, /login, /admin/home, /authors/10000000-0000-4000-8000-000000000005, /authors/10000000-0000-4000-8000-000000000005/poems/30000000-0000-4000-8000-000000000051
import { expect, test, type Locator, type Page } from "@playwright/test";

import { waitForHydration } from "./support/hydration";
import { signInAsAdmin } from "./support/sign-in-as-admin";

/** author5 owns four seeded poems (`supabase/seed.sql`); the first one is chosen for the featured section. */
const AUTHOR_ID = "10000000-0000-4000-8000-000000000005";
const POEM_ID = "30000000-0000-4000-8000-000000000051";
const POEM_TITLE = "Осенний сад";
const AUTHOR_NAME = "Ольга Северина";

const ADD_BUTTON = "Показать на главной";
const ADDED_NOTICE = "Показано на главной.";
const PAGE_TITLE = "Главная страница";
const REMOVE_BUTTON = /^Убрать/;

/** The about and closing headings are edited in Contentful: only their place and that they are not empty is checked. */
const CONTENTFUL_HEADING = /\S/;
const SHARED_HEADINGS = [
  "Избранные произведения",
  CONTENTFUL_HEADING,
  "Авторы проекта",
  "Последние публикации",
] as const;
const ABOUT_POSITION = SHARED_HEADINGS.indexOf(CONTENTFUL_HEADING);
const ABOUT_LINK = "Подробнее о проекте";
const INVITATION_BUTTON = "Присоединиться к проекту";

const VIEWPORT_HEIGHT = 900;
const VIEWPORTS = [360, 768, 1280] as const;
const COLUMN_VIEWPORT = { width: 1440, height: VIEWPORT_HEIGHT };
/** The 896 px page column less its 24 px side padding. */
const COLUMN_CONTENT_PX = 848;
/** The featured poems and the project authors. */
const CARD_GRIDS = 2;
const CARDS_PER_ROW = 2;

/** The chosen poem has no picture of its own, so its card shows the shared one. */
const SHARED_COVER_SOURCE = /poem-cover-placeholder/;
/** The shared picture is 3:2 itself, so only the ratio set in the styles tells a fixed box from the picture's own shape. */
const COVER_BOX = { ratio: 1.5, styleRatio: "3 / 2" } as const;
const RATIO_DIGITS = 2;

/** Presses «Показать на главной» on a public page and waits for the result line. */
async function addFrom(page: Page, path: string): Promise<void> {
  await page.goto(path);
  await waitForHydration(page);
  const button = page.getByRole("button", { name: ADD_BUTTON });
  await expect(button).toBeEnabled();
  await button.click();
  await expect(page.getByText(ADDED_NOTICE)).toBeVisible();
}

/** Opens `/admin/home` and removes every entry through the app, so the scenario starts and ends on empty lists. */
async function clearLists(page: Page): Promise<void> {
  await page.goto("/admin/home");
  await waitForHydration(page);
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1, name: PAGE_TITLE })).toBeVisible();
  const removeButtons = main.getByRole("button", { name: REMOVE_BUTTON });
  while ((await removeButtons.count()) > 0) {
    const before = await removeButtons.count();
    await removeButtons.first().click();
    await expect(removeButtons).toHaveCount(before - 1);
  }
}

/** The page's width, to compare with the viewport's: a wider page scrolls sideways. */
async function documentWidth(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth);
}

/** The card's cover is the shared picture, loaded, in the fixed 3:2 box. */
async function expectSharedCover(card: Locator): Promise<void> {
  const cover = card.locator("img");
  await expect(cover).toHaveAttribute("src", SHARED_COVER_SOURCE);
  // The browser loads a cover only when it comes near the viewport.
  await cover.scrollIntoViewIfNeeded();
  await expect(cover).not.toHaveJSProperty("naturalWidth", 0);
  const box = await cover.evaluate((image) => {
    const { width, height } = image.getBoundingClientRect();
    return { ratio: width / height, styleRatio: getComputedStyle(image).aspectRatio };
  });
  expect(box.ratio).toBeCloseTo(COVER_BOX.ratio, RATIO_DIGITS);
  expect(box.styleRatio).toBe(COVER_BOX.styleRatio);
}

/** The second hero button by visitor (FR-1 of ui-polish-and-theme-switcher); the seeded admin has no public profile. */
const GUEST_BUTTON = { name: "Стать участником", href: "/login" } as const;
const ADMIN_BUTTON = { name: "Стать автором", href: "/account/author" } as const;

/** The five shared sections, plus the closing invitation only for a visitor who is not signed in (FR-6). */
async function expectSections(
  page: Page,
  { withInvitation, secondButton }: { withInvitation: boolean; secondButton: { name: string; href: string } },
): Promise<void> {
  const main = page.getByRole("main");
  await expect(main.getByRole("heading", { level: 1 })).toHaveCount(1);
  const headings = withInvitation ? [...SHARED_HEADINGS, CONTENTFUL_HEADING] : [...SHARED_HEADINGS];
  await expect(main.getByRole("heading", { level: 2 })).toHaveText(headings);
  await expect(main.getByRole("link", { name: "Читать произведения" })).toHaveAttribute("href", "/authors");
  await expect(main.getByRole("link", { name: secondButton.name })).toHaveAttribute("href", secondButton.href);
  // The two Contentful headings look alike to the check above, so each section's own link pins its place.
  const sections = main.locator("section").filter({ has: page.getByRole("heading", { level: 2 }) });
  const aboutLink = sections.nth(ABOUT_POSITION).getByRole("link", { name: ABOUT_LINK });
  await expect(aboutLink).toHaveAttribute("href", "/about");
  const invitationButton = sections.last().getByRole("link", { name: INVITATION_BUTTON });
  if (withInvitation) await expect(invitationButton).toHaveAttribute("href", "/signup");
  else await expect(main.getByRole("link", { name: INVITATION_BUTTON })).toHaveCount(0);
}

// The chosen lists are shared, so this runs in the project that runs after the rest; it removes everything it
// added through the app before it ends.
// implements FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, FR-13, NFR-2, NFR-5 of home-page-sections: the sections for a guest and, without the closing invitation, a signed-in admin.
test(
  "the home page shows six sections to a guest and five to a signed-in admin, without sideways scrolling",
  { tag: ["@home-page-sections"] },
  async ({ page, browser, baseURL }) => {
    await signInAsAdmin(page);
    await clearLists(page);

    try {
      await addFrom(page, `/authors/${AUTHOR_ID}/poems/${POEM_ID}`);
      await addFrom(page, `/authors/${AUTHOR_ID}`);

      // A guest's page is the cached one the admin's change has just expired (FR-13).
      const guestContext = await browser.newContext({ baseURL });
      const guest = await guestContext.newPage();
      await guest.setViewportSize({ width: VIEWPORTS[2], height: VIEWPORT_HEIGHT });
      await guest.goto("/");
      const guestMain = guest.getByRole("main");
      await expectSections(guest, { withInvitation: true, secondButton: GUEST_BUTTON });
      await expect(guestMain.getByRole("link", { name: `${POEM_TITLE}, ${AUTHOR_NAME}` })).toHaveAttribute(
        "href",
        `/authors/${AUTHOR_ID}/poems/${POEM_ID}`,
      );
      await expect(guestMain.getByRole("link", { name: new RegExp(AUTHOR_NAME) }).first()).toBeVisible();

      // implements FR-6 of responsive-header-and-layout-polish: two cards per row, edge to edge of the column.
      await guest.setViewportSize(COLUMN_VIEWPORT);
      const headingBox = await guestMain.getByRole("heading", { level: 2, name: SHARED_HEADINGS[0] }).boundingBox();
      const grids = await guestMain.locator("ul.grid").evaluateAll((lists) =>
        lists.map((list) => {
          const box = list.getBoundingClientRect();
          const tracks = getComputedStyle(list).gridTemplateColumns.split(" ");
          return { left: box.left, width: box.width, tracks: tracks.length };
        }),
      );
      expect(grids).toHaveLength(CARD_GRIDS);
      for (const grid of grids) expect(grid).toEqual({ left: headingBox?.x, width: COLUMN_CONTENT_PX, tracks: CARDS_PER_ROW });

      // NFR-2: no sideways scroll at a phone, a tablet and a desktop width.
      for (const width of VIEWPORTS) {
        await guest.setViewportSize({ width, height: VIEWPORT_HEIGHT });
        await guest.goto("/");
        await expect(guestMain.getByRole("heading", { level: 1 })).toBeVisible();
        expect(await documentWidth(guest)).toBeLessThanOrEqual(width);
        // implements FR-1, FR-2 of uniform-featured-covers: a poem without a picture has a loaded 3:2 cover.
        await expectSharedCover(guestMain.getByRole("link", { name: `${POEM_TITLE}, ${AUTHOR_NAME}` }));
      }
      await guestContext.close();

      // FR-6: the signed-in admin sees the same five sections and no closing invitation.
      await page.goto("/");
      await expectSections(page, { withInvitation: false, secondButton: ADMIN_BUTTON });
    } finally {
      await clearLists(page);
    }
  },
);
