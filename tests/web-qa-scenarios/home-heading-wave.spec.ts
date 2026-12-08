// pages: /, /about, /authors
import { expect, test, type Locator, type Page } from "@playwright/test";

import { waitForHydration } from "./support/hydration";

const PHONE = { width: 320, height: 640 };
const DESKTOP = { width: 1440, height: 900 };
const VIEWPORTS = [PHONE, DESKTOP] as const;
const ABOUT_HEADING = "О проекте";
const INVITATION_HEADING = "Станьте частью Поэтического Хаба";
const ABOUT_LINK = "Подробнее о проекте";
const LETTERS = "[data-letter]";
/** A weight well above the heading's resting 600: the swell is on a letter. */
const HEAVY_WEIGHT = 750;
const WAVE_TIMEOUT_MS = 10_000;
/** A letter stays heavy for about a third of a second: the default, widening poll intervals can step over it. */
const WEIGHT_POLL_MS = 50;
const LAYOUT_TOLERANCE_PX = 0.2;

interface Layout {
  readonly width: number;
  readonly height: number;
  readonly nextOffset: number;
}

/** The heading's box and where the block under it starts, to find that nothing moved. */
async function layoutOf(heading: Locator) {
  return heading.evaluate((element) => {
    const box = element.getBoundingClientRect();
    const next = element.nextElementSibling?.getBoundingClientRect();
    return {
      width: box.width,
      height: box.height,
      nextOffset: next ? next.top - box.top : 0,
    };
  });
}

/** The same layout up to the browser's own rounding of a line measured in pieces. */
function expectSameLayout(actual: Layout, expected: Layout) {
  for (const key of ["width", "height", "nextOffset"] as const) {
    expect(Math.abs(actual[key] - expected[key]), key).toBeLessThan(LAYOUT_TOLERANCE_PX);
  }
}

async function pageOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

// implements FR-11, NFR-3 of responsive-header-and-layout-polish
for (const viewport of VIEWPORTS) {
  test(
    `a section heading waves once without moving the page at ${viewport.width}px`,
    { tag: ["@responsive-header-and-layout-polish"] },
    async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.goto("/");
      await waitForHydration(page);
      const main = page.getByRole("main");
      const heading = main.getByRole("heading", { level: 2, name: INVITATION_HEADING });
      const atRest = await layoutOf(heading);

      await heading.scrollIntoViewIfNeeded();
      await heading.evaluate((element) => element.scrollIntoView({ block: "center" }));
      const heavy = heading.locator(LETTERS).first();
      await expect
        .poll(
          async () => {
            const weight = await heavy.evaluate((letter) => (letter as HTMLElement).style.fontWeight);
            return Number(weight);
          },
          { intervals: [WEIGHT_POLL_MS] },
        )
        .toBeGreaterThan(HEAVY_WEIGHT);
      const during = await layoutOf(heading);
      expectSameLayout(during, atRest);
      const overflow = await pageOverflow(page);
      expect(overflow).toBe(0);
      await expect(main.getByRole("heading", { level: 1 }).locator(LETTERS)).toHaveCount(0);

      await expect(heading.locator(LETTERS)).toHaveCount(0, { timeout: WAVE_TIMEOUT_MS });
      const after = await layoutOf(heading);
      expectSameLayout(after, atRest);
      await expect(heading).toHaveText(INVITATION_HEADING);
    },
  );
}

// implements FR-11 of responsive-header-and-layout-polish
test(
  "the authors page's title does not wave",
  { tag: ["@responsive-header-and-layout-polish"] },
  async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/authors");
    await waitForHydration(page);
    const title = page.getByRole("main").getByRole("heading", { level: 1 });

    await expect(title).toBeInViewport();
    // Longer than an observer takes to report: a wave would have started by now.
    await page.waitForTimeout(1000);

    await expect(title.locator(LETTERS)).toHaveCount(0);
  },
);

const INVITATION_WIDTHS = [
  { width: 320, bleeds: true },
  { width: 768, bleeds: true },
  { width: 1440, bleeds: false },
] as const;
const COLUMN_PX = 896;
const WIDE_SIDE_PADDING_PX = 24;

// implements FR-6 of responsive-header-and-layout-polish
test(
  "the closing invitation spans the screen below the column's width and sits in the column above it",
  { tag: ["@responsive-header-and-layout-polish"] },
  async ({ page }) => {
    for (const { width, bleeds } of INVITATION_WIDTHS) {
      await page.setViewportSize({ width, height: DESKTOP.height });
      await page.goto("/");
      const heading = page.getByRole("main").getByRole("heading", { level: 2, name: INVITATION_HEADING });

      const frame = await heading.evaluate((element) => {
        const box = element.parentElement!.getBoundingClientRect();
        const style = getComputedStyle(element.parentElement!);
        const viewport = document.documentElement.clientWidth;
        return { left: box.left, width: box.width, viewport, sideBorder: style.borderLeftWidth, radius: style.borderTopLeftRadius };
      });

      const overflow = await pageOverflow(page);
      expect(overflow).toBe(0);
      if (bleeds) {
        expect(frame).toMatchObject({ left: 0, width: frame.viewport, sideBorder: "0px", radius: "0px" });
      } else {
        const columnContent = COLUMN_PX - 2 * WIDE_SIDE_PADDING_PX;
        expect(frame.width).toBe(columnContent);
        expect(frame.sideBorder).toBe("1px");
        expect(frame.radius).not.toBe("0px");
      }
    }
  },
);

// implements FR-11 of responsive-header-and-layout-polish
test(
  "a heading left mid-wave is at rest after Back and does not wave again",
  { tag: ["@responsive-header-and-layout-polish"] },
  async ({ page }) => {
    await page.setViewportSize(DESKTOP);
    await page.goto("/");
    await waitForHydration(page);
    const main = page.getByRole("main");
    const heading = main.getByRole("heading", { level: 2, name: ABOUT_HEADING });
    await heading.evaluate((element) => element.scrollIntoView({ block: "center" }));
    await expect(heading.locator(LETTERS).first()).toBeAttached();

    await main.getByRole("link", { name: ABOUT_LINK }).click();
    await expect(page).toHaveURL(/\/about$/);
    await page.goBack();
    await heading.evaluate((element) => element.scrollIntoView({ block: "center" }));

    await expect(heading).toBeInViewport();
    await expect(heading.locator(LETTERS)).toHaveCount(0);
    // Longer than the observer takes to report: a replay would have started by now.
    await page.waitForTimeout(1000);
    await expect(heading.locator(LETTERS)).toHaveCount(0);
  },
);
