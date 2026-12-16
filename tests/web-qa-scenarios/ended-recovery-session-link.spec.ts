// pages: /login, /auth/confirm, /reset-password
import { expect, test } from "@playwright/test";

import { requestRecoveryLink } from "./support/recovery-letter";

// One address per repeat, shared with no other scenario that asks for a letter.
const ADDRESSES = ["author4@example.test", "author5@example.test", "draft-author@example.test"];
const AUTH_COOKIE = /^sb-.*-auth-token/;

// implements FR-1 of guest-only-auth-pages
test(
  "after the recovery session ends, the new-password form links to the offer of a new letter",
  { tag: ["@guest-only-auth-pages", "@local-stack"] },
  async ({ page, context }, testInfo) => {
    const link = await requestRecoveryLink(page, ADDRESSES[testInfo.repeatEachIndex % ADDRESSES.length]);
    await page.goto(link);
    await expect(page).toHaveURL(/\/reset-password$/);
    const main = page.getByRole("main");
    const field = main.getByLabel("Новый пароль");
    await expect(field).toBeVisible();
    await context.clearCookies({ name: AUTH_COOKIE });

    // The session is gone, so nothing is saved and no password changes. Retried until the form has hydrated.
    const backLink = main.getByRole("link", { name: "Перейти ко входу" });
    await expect(async () => {
      if (await backLink.isHidden()) {
        await field.fill("Never-saved-password-1", { timeout: 1_000 });
        await main.getByRole("button", { name: "Сохранить пароль" }).click({ timeout: 1_000 });
      }
      await expect(backLink).toBeVisible({ timeout: 3_000 });
    }).toPass({ timeout: 20_000 });
    await backLink.click();

    await expect(page).toHaveURL(/\/login\?error=recovery-failed$/);
    await expect(main.getByRole("button", { name: "Отправить письмо" })).toBeVisible();
  },
);
