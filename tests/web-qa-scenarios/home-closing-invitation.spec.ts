// pages: /
import { expect, test, type Page } from "@playwright/test";

import { homeSectionHeading } from "./support/home-section-heading";

const VIEWPORT_HEIGHT = 900;
const INVITATION_BUTTON = "Присоединиться к проекту";
const INVITATION_WIDTHS = [
  { width: 320, bleeds: true },
  { width: 768, bleeds: true },
  { width: 1440, bleeds: false },
] as const;
const COLUMN_PX = 896;
const WIDE_SIDE_PADDING_PX = 24;

async function pageOverflow(page: Page): Promise<number> {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

// implements FR-6 of responsive-header-and-layout-polish
test(
  "the closing invitation spans the screen below the column's width and sits in the column above it",
  { tag: ["@responsive-header-and-layout-polish"] },
  async ({ page }) => {
    for (const { width, bleeds } of INVITATION_WIDTHS) {
      await page.setViewportSize({ width, height: VIEWPORT_HEIGHT });
      await page.goto("/");
      const heading = homeSectionHeading(page, INVITATION_BUTTON);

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
