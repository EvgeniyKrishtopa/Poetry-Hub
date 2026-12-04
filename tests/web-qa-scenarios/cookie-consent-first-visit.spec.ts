// pages: /, /privacy
import { expect, test } from "@playwright/test";

import { answerPanel, CONSENT_COOKIE, consentPanel, storedAnalytics } from "./support/cookie-consent";
import { waitForHydration } from "./support/hydration";

const LOCAL_HOSTNAMES = ["localhost", "127.0.0.1"];
/** Sub-pixel layout differences between two boxes that touch. */
const ROUNDING_TOLERANCE_PX = 1;
const SCROLL_TIMEOUT_MS = 10_000;

// implements FR-1, FR-2 and NFR-2 of add-cookie-consent: the panel asks without setting a cookie; accepting hides
// it without a reload and after one, requests no outside host and adds only the consent cookie.
test("a first visit is asked once, and accepting adds only the consent cookie", { tag: ["@add-cookie-consent"] }, async ({ page }) => {
  const outsideHosts: string[] = [];
  page.on("request", (request) => {
    const requestUrl = request.url();
    const { hostname, protocol } = new URL(requestUrl);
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

// implements FR-1 of add-cookie-consent: the panel is not modal; it stays across its privacy link, and at the end
// of the page the content and the footer scroll fully above it.
test("following the panel's privacy link keeps the panel below the end of the page", { tag: ["@add-cookie-consent"] }, async ({ page }) => {
  await page.goto("/");
  await waitForHydration(page);
  const panel = consentPanel(page);
  await panel.getByRole("link", { name: "Политика конфиденциальности" }).click();
  await expect(page).toHaveURL(/\/privacy$/);
  await expect(page.getByRole("main").getByRole("heading", { level: 1 })).toBeVisible();
  await expect(panel).toBeVisible();

  const main = page.getByRole("main");
  const footer = page.getByRole("contentinfo");
  // Retried: the page's content can still be streaming in when the first scroll happens.
  await expect(async () => {
    await page.evaluate(() => window.scrollTo({ top: document.documentElement.scrollHeight, behavior: "instant" }));
    const panelBox = await panel.boundingBox();
    const mainBox = await main.boundingBox();
    const footerBox = await footer.boundingBox();
    if (!panelBox || !mainBox || !footerBox) throw new Error("The panel, main or footer has no box.");
    const mainBottom = mainBox.y + mainBox.height;
    const footerBottom = footerBox.y + footerBox.height;
    expect(mainBottom).toBeLessThanOrEqual(panelBox.y + ROUNDING_TOLERANCE_PX);
    expect(footerBottom).toBeLessThanOrEqual(panelBox.y + ROUNDING_TOLERANCE_PX);
  }).toPass({ timeout: SCROLL_TIMEOUT_MS });
});
