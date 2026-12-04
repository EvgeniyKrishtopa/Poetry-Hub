// pages: /
import { expect, test } from "@playwright/test";

import { answerPanel, consentPanel, storedAnalytics } from "./support/cookie-consent";
import { waitForHydration } from "./support/hydration";

// implements FR-2 and FR-4 of add-cookie-consent: the footer button withdraws the answer and focuses the panel;
// the new answer is stored and focus returns to the button.
test("the cookie settings button withdraws the answer and takes focus back after the new one", { tag: ["@add-cookie-consent"] }, async ({ page }) => {
  await page.goto("/");
  await waitForHydration(page);
  await answerPanel(page, "Принять все");

  const settings = page.getByRole("contentinfo").getByRole("button", { name: "Настройки cookie" });
  const panel = consentPanel(page);
  // A marker on the window survives only while the page is not reloaded.
  await page.evaluate(() => Object.assign(window, { consentMarker: true }));
  await settings.click();
  await expect(panel).toBeFocused();
  const markerKept = await page.evaluate(() => "consentMarker" in window);
  expect(markerKept).toBe(true);
  const withdrawn = await storedAnalytics(page);
  expect(withdrawn).toBeUndefined();

  await answerPanel(page, "Только необходимые");
  await expect(settings).toBeFocused();
  const analytics = await storedAnalytics(page);
  expect(analytics).toBe(false);
});
