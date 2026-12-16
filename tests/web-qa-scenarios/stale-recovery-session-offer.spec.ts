// pages: /login, /reset-password
import { expect, test } from "@playwright/test";

import { signIn } from "./support/sign-in";

// implements FR-1 of guest-only-auth-pages
test("a reader signed in by password is offered a new letter, not sent home", { tag: ["@guest-only-auth-pages"] }, async ({
  page,
}) => {
  await signIn(page, "author3@example.test");

  await page.goto("/reset-password");

  await expect(page).toHaveURL(/\/login\?error=recovery-failed$/);
  const main = page.getByRole("main");
  await expect(main.getByRole("alert")).toContainText("Ссылка для восстановления недействительна или устарела.");
  await expect(main.getByRole("button", { name: "Отправить письмо" })).toBeVisible();
});
