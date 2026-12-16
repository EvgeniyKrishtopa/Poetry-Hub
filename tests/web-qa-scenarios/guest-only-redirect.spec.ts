// pages: /login, /signup, /
import { expect, test } from "@playwright/test";

import { signIn } from "./support/sign-in";

const GUEST_ONLY_ADDRESSES = ["/login", "/signup", "/signup/", "/login?error=confirm-failed"];

// implements FR-1 of guest-only-auth-pages
test("a signed-in reader is sent home from sign-in and sign-up", { tag: ["@guest-only-auth-pages"] }, async ({
  page,
}) => {
  await signIn(page, "author2@example.test");

  for (const address of GUEST_ONLY_ADDRESSES) {
    await page.goto(address);
    await expect(page).toHaveURL("/");
  }
});
