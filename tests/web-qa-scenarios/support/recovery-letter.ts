import { expect, type Page } from "@playwright/test";

import { waitForHydration } from "./hydration";

/** The local stack's mail catcher (`supabase/config.toml`, `[inbucket]`): no letter leaves the machine. */
const MAILPIT_URL = "http://127.0.0.1:54324";
const LETTER_TIMEOUT_MS = 20_000;
const CONFIRM_LINK_PATTERN = /href="([^"]*\/auth\/confirm\?[^"]*)"/;

interface MailpitMessage {
  readonly ID: string;
}

async function findLetters(page: Page, email: string): Promise<MailpitMessage[]> {
  const found = await page.request.get(`${MAILPIT_URL}/api/v1/search`, { params: { query: `to:"${email}"` } });
  const { messages } = (await found.json()) as { messages: MailpitMessage[] };
  return messages;
}

/**
 * Asks for a recovery letter from the offer on `/login` and returns the path of its link. It changes no password.
 * Each caller running at the same time needs its own address: a new letter cancels the previous link.
 */
export async function requestRecoveryLink(page: Page, email: string): Promise<string> {
  await page.goto("/login?error=recovery-failed");
  await waitForHydration(page);
  const main = page.getByRole("main");
  const button = main.getByRole("button", { name: "Отправить письмо" });
  // Letters already there are told apart by id, not by time: the mail catcher's clock can lag the host's.
  const earlierIds = new Set((await findLetters(page, email)).map((message) => message.ID));
  // Retried because the form hydrates after the body marker, and the button waits for the captcha.
  await expect(async () => {
    await expect(button).toBeEnabled();
    await main.getByLabel("Электронная почта").fill(email);
    await button.click();
    await expect(main.getByRole("status").filter({ hasText: "мы отправили письмо" })).toBeVisible({ timeout: 3_000 });
  }).toPass({ timeout: LETTER_TIMEOUT_MS });

  let link = "";
  await expect(async () => {
    const messages = await findLetters(page, email);
    const letter = messages.find((message) => !earlierIds.has(message.ID));
    expect(letter).toBeDefined();
    const answer = await page.request.get(`${MAILPIT_URL}/api/v1/message/${letter?.ID}`);
    const { HTML } = (await answer.json()) as { HTML: string };
    link = CONFIRM_LINK_PATTERN.exec(HTML)?.[1].replaceAll("&amp;", "&") ?? "";
    expect(link).not.toBe("");
  }).toPass({ timeout: LETTER_TIMEOUT_MS });

  const { pathname, search } = new URL(link);
  return `${pathname}${search}`;
}
