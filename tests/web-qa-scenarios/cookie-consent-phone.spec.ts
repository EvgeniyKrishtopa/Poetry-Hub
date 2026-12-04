// pages: /
import { expect, test } from "@playwright/test";

import { consentPanel } from "./support/cookie-consent";
import { waitForHydration } from "./support/hydration";

const PHONE_VIEWPORT = { width: 390, height: 844 };
const MAX_PANEL_HEIGHT = PHONE_VIEWPORT.height / 2;
const FOOTER_ITEM_COUNT = 4;

test.use({ viewport: PHONE_VIEWPORT });

// implements FR-1 of add-cookie-consent and FR-3 of site-footer: on a phone the panel takes at most half the
// screen, nothing scrolls sideways, and the footer navigation stands one item per line.
test("on a phone the panel takes at most half the screen and the footer items are stacked", { tag: ["@add-cookie-consent"] }, async ({ page }) => {
  await page.goto("/");
  await waitForHydration(page);

  const panel = consentPanel(page);
  await expect(panel).toBeVisible();
  const panelBox = await panel.boundingBox();
  expect(panelBox?.height).toBeLessThanOrEqual(MAX_PANEL_HEIGHT);
  const sidewaysOverflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(sidewaysOverflow).toBeLessThanOrEqual(0);

  const items = page.getByRole("contentinfo").getByRole("listitem");
  await expect(items).toHaveCount(FOOTER_ITEM_COUNT);
  const boxes = await items.evaluateAll((elements) =>
    elements.map((element) => {
      const rect = element.getBoundingClientRect();
      return { left: rect.left, top: rect.top, bottom: rect.bottom };
    }),
  );
  for (const [index, box] of boxes.entries()) {
    expect(box.left).toBe(boxes[0].left);
    if (index > 0) expect(box.top).toBeGreaterThanOrEqual(boxes[index - 1].bottom);
  }
});
