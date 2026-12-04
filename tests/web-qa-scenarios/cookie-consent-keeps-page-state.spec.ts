// pages: /login, /
import { expect, test } from "@playwright/test";

import { answerPanel, consentPanel, storedAnalytics } from "./support/cookie-consent";
import { waitForHydration } from "./support/hydration";
import { signIn } from "./support/sign-in";

/** `author2@example.test` in `supabase/seed.sql`; signing in creates nothing. */
const EMAIL = "author2@example.test";
const SHORT_VIEWPORT = { width: 1280, height: 600 };

// implements FR-2 of add-cookie-consent: an answer keeps what was typed, and a refusal leaves sign-in working.
test("refusing keeps the typed email, and sign-in still works", { tag: ["@add-cookie-consent"] }, async ({ page }) => {
  await page.goto("/login");
  await waitForHydration(page);
  const main = page.getByRole("main");
  const email = main.getByLabel("Электронная почта");
  // Enabled only once the streamed form has hydrated and the captcha has passed; typing earlier can be wiped.
  await expect(main.getByRole("button", { name: "Войти", exact: true })).toBeEnabled();
  await email.fill(EMAIL);

  await answerPanel(page, "Только необходимые");
  await expect(email).toHaveValue(EMAIL);

  await signIn(page, EMAIL);
  await expect(consentPanel(page)).toHaveCount(0);
  const analytics = await storedAnalytics(page);
  expect(analytics).toBe(false);
});

// implements FR-2 of add-cookie-consent: a first-visit answer moves neither focus nor the scroll position.
test.describe("scrolled mid-page", () => {
  test.use({ viewport: SHORT_VIEWPORT });

  test("a first-visit answer moves neither focus nor scroll", { tag: ["@add-cookie-consent"] }, async ({ page }) => {
    await page.goto("/", { waitUntil: "networkidle" });
    await waitForHydration(page);
    await expect(consentPanel(page)).toBeVisible();
    const scrolledTo = await page.evaluate(() => {
      const middle = Math.floor((document.documentElement.scrollHeight - window.innerHeight) / 2);
      window.scrollTo({ top: middle, behavior: "instant" });
      return window.scrollY;
    });
    expect(scrolledTo).toBeGreaterThan(0);

    await answerPanel(page, "Принять все");

    const scrollAfter = await page.evaluate(() => window.scrollY);
    expect(scrollAfter).toBe(scrolledTo);
    const focusStayed = await page.evaluate(() => document.activeElement === document.body);
    expect(focusStayed).toBe(true);
  });
});
