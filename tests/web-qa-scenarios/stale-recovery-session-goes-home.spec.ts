// pages: /login, /reset-password, /
import { expect, test } from "@playwright/test";

import { signIn } from "./support/sign-in";

// implements FR-1 of guest-only-auth-pages
test(
  "a reader signed in by password who opens the new-password page ends on the home page",
  { tag: ["@guest-only-auth-pages"] },
  async ({ page }) => {
    await signIn(page, "author3@example.test");

    await page.goto("/reset-password");

    await expect(page).toHaveURL("/");
  },
);
