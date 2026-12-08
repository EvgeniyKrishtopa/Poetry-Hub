// pages: /login, /account/poems, /account/poems/<poem id>/edit
import { expect, test, type Page } from "@playwright/test";

import { answerPanel } from "./support/cookie-consent";
import { waitForHydration } from "./support/hydration";
import { signIn } from "./support/sign-in";

/** `author5@example.test` in `supabase/seed.sql`: a public author with seeded poems. */
const EMAIL = "author5@example.test";
const PHONE = { width: 390, height: 844 };
/** The footer's notice: plain text below the open panel, so pressing it is outside the header and follows nothing. */
const FOOTER_NOTICE = /©/;
const SIGN_OUT_FAILED = "Не удалось выйти. Попробуйте ещё раз.";

const banner = (page: Page) => page.getByRole("banner");
const menuButton = (page: Page) => banner(page).getByRole("button", { name: "Меню" });

// Nothing is saved and nobody is signed out: the draft is discarded and the only sign-out is sent offline.
// implements FR-3 and FR-4 of responsive-header-and-layout-polish: dismissing, the leave guard and the failure line.
test(
  "on a phone the menu closes on Escape and an outside press, guards a draft and keeps a sign-out failure",
  { tag: ["@responsive-header-and-layout-polish"] },
  async ({ page }) => {
    await signIn(page, EMAIL);
    await page.setViewportSize(PHONE);
    await page.goto("/account/poems");
    await waitForHydration(page);
    // The unanswered cookie panel is stuck to the bottom and would take the press meant for the page.
    await answerPanel(page, "Только необходимые");
    const main = page.getByRole("main");
    const button = menuButton(page);
    const authorsLink = banner(page).getByRole("link", { name: "Наши авторы" });

    await button.click();
    // Focus leaves the button first, so its return after Escape is the menu's doing.
    await authorsLink.focus();
    await expect(authorsLink).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(button).toBeFocused();

    await button.click();
    await page.getByRole("contentinfo").getByText(FOOTER_NOTICE).click();
    await expect(button).toHaveAttribute("aria-expanded", "false");
    await expect(page).toHaveURL(/\/account\/poems$/);

    const poemLink = main.locator('a[href^="/account/poems/"]:not([href*="new"]):not([href*="collections"])').first();
    const poemPath = await poemLink.getAttribute("href");
    const editPath = `${poemPath}/edit`;
    await page.goto(editPath);
    await waitForHydration(page);
    await main.getByRole("textbox", { name: "Название произведения" }).fill("QA несохранённый черновик");

    await button.click();
    await authorsLink.click();
    const dialog = page.getByRole("dialog", { name: "Есть несохранённые изменения" });
    await expect(dialog).toBeVisible();
    await dialog.getByRole("button", { name: "Продолжить редактирование" }).click();
    await expect(dialog).toBeHidden();
    await expect(authorsLink).toBeFocused();
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await expect(page).toHaveURL(new RegExp(`${editPath}$`));

    await page.keyboard.press("Escape");
    await main.getByRole("button", { name: "Отменить изменения" }).click();
    await expect(main.getByRole("link", { name: "Вернуться на страницу произведения" })).toBeVisible();

    await page.context().setOffline(true);
    await button.click();
    const signOut = banner(page).getByRole("button", { name: "Выйти" });
    await signOut.click();
    const failure = banner(page).getByRole("alert");
    await expect(failure).toHaveText(SIGN_OUT_FAILED);
    await expect(button).toHaveAttribute("aria-expanded", "true");
    await page.keyboard.press("Escape");
    await expect(button).toHaveAttribute("aria-expanded", "false");
    // The panel stays visible while it moves out: the line is judged only once the menu is gone.
    await expect(signOut).toBeHidden();
    await expect(failure).toBeVisible();
  },
);
