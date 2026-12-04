import { expect, type Locator, type Page } from "@playwright/test";

export const CONSENT_COOKIE = "cookie_consent";

/** How long one answer attempt may take to remove the panel before it is retried. */
const ANSWER_ATTEMPT_TIMEOUT_MS = 3_000;
/** Bounds the whole retry, so a panel that never leaves fails here and not as a whole-test timeout. */
const ANSWER_TIMEOUT_MS = 20_000;

export function consentPanel(page: Page): Locator {
  return page.getByRole("region", { name: "Файлы cookie" });
}

/** Answers the panel and waits until it is gone. It streams in its own Suspense boundary and can hydrate late. */
export async function answerPanel(page: Page, answer: "Принять все" | "Только необходимые"): Promise<void> {
  const panel = consentPanel(page);
  await expect(panel).toBeVisible();
  await expect(async () => {
    const shown = await panel.count();
    // Bounded: the panel can leave between the count and the click, whose button then never comes back.
    if (shown > 0) await panel.getByRole("button", { name: answer }).click({ timeout: ANSWER_ATTEMPT_TIMEOUT_MS });
    await expect(panel).toHaveCount(0, { timeout: ANSWER_ATTEMPT_TIMEOUT_MS });
  }).toPass({ timeout: ANSWER_TIMEOUT_MS });
}

/** The stored answer's analytics decision, or `undefined` without a consent cookie. */
export async function storedAnalytics(page: Page): Promise<boolean | undefined> {
  const cookies = await page.context().cookies();
  const cookie = cookies.find(({ name }) => name === CONSENT_COOKIE);
  if (!cookie) return undefined;
  const text = decodeURIComponent(cookie.value);
  const record = JSON.parse(text) as { analytics: boolean };
  return record.analytics;
}
