// pages: /
import { expect, test } from "@playwright/test";

import { answerPanel, CONSENT_COOKIE, consentPanel, storedAnalytics } from "./support/cookie-consent";
import { waitForHydration } from "./support/hydration";

const LOCAL_HOSTNAMES = ["localhost", "127.0.0.1"];

// implements FR-1, FR-2 and NFR-2 of add-cookie-consent: the panel asks without setting a cookie; accepting hides
// it without a reload and after one, requests no outside host and adds only the consent cookie.
test("a first visit is asked once, and accepting adds only the consent cookie", { tag: ["@add-cookie-consent"] }, async ({ page }) => {
  const outsideHosts: string[] = [];
  page.on("request", (request) => {
    const { hostname, protocol } = new URL(request.url());
    if (protocol.startsWith("http") && !LOCAL_HOSTNAMES.includes(hostname)) outsideHosts.push(hostname);
  });

  await page.goto("/");
  await waitForHydration(page);
  const panel = consentPanel(page);
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("link", { name: "Политика конфиденциальности" })).toHaveAttribute("href", "/privacy");
  const cookiesBefore = await page.context().cookies();
  expect(cookiesBefore.map(({ name }) => name)).toEqual([]);

  // A marker on the window survives only while the page is not reloaded.
  await page.evaluate(() => Object.assign(window, { consentMarker: true }));
  await answerPanel(page, "Принять все");
  const markerKept = await page.evaluate(() => "consentMarker" in window);
  expect(markerKept).toBe(true);
  const analytics = await storedAnalytics(page);
  expect(analytics).toBe(true);

  await page.reload({ waitUntil: "networkidle" });
  await waitForHydration(page);
  await expect(panel).toHaveCount(0);
  const cookiesAfter = await page.context().cookies();
  expect(cookiesAfter.map(({ name }) => name)).toEqual([CONSENT_COOKIE]);
  expect(outsideHosts).toEqual([]);
});
