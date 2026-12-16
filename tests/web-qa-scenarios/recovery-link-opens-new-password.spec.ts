// pages: /login, /auth/confirm, /reset-password
import { expect, test } from "@playwright/test";

import { requestRecoveryLink } from "./support/recovery-letter";
import { signIn } from "./support/sign-in";

// One address per repeat, shared with no other scenario that asks for a letter.
const ADDRESSES = ["author1@example.test", "author2@example.test", "author3@example.test"];

// implements FR-1 of guest-only-auth-pages
test(
  "a recovery link opens the new-password form, also for a reader already signed in",
  { tag: ["@guest-only-auth-pages", "@local-stack"] },
  async ({ page }, testInfo) => {
    const email = ADDRESSES[testInfo.repeatEachIndex % ADDRESSES.length];
    const link = await requestRecoveryLink(page, email);
    await signIn(page, email);

    await page.goto(link);

    await expect(page).toHaveURL(/\/reset-password$/);
    await expect(page.getByRole("main").getByLabel("Новый пароль")).toBeVisible();
  },
);
