import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";

import { saveConsentAction } from "../../actions/cookie-consent.actions";
import { CookieConsentPanel } from "../../components/CookieConsentPanel/CookieConsentPanel";
import {
  CONSENT_CHOICE,
  CONSENT_PANEL_ID,
  CONSENT_SETTINGS_BUTTON_ID,
} from "../../model/cookie-consent.constants";

const navigation = vi.hoisted(() => ({ pathname: "/" }));

vi.mock("next/navigation", () => ({ usePathname: () => navigation.pathname }));
vi.mock("../../actions/cookie-consent.actions", () => ({ saveConsentAction: vi.fn() }));
vi.mock("@/shared/lib/error-reporting/report-rejected-call", () => ({ reportRejectedCall: vi.fn() }));

type SaveResult = Awaited<ReturnType<typeof saveConsentAction>>;

const TITLE = "Файлы cookie";
const TEXT =
  "Мы используем cookie. Необходимые нужны для входа в аккаунт и защиты сайта и работают всегда. Аналитические помогают понять, как читают сайт, и включаются только с вашего разрешения.";
const ACCEPT_ALL = "Принять все";
const NECESSARY_ONLY = "Только необходимые";
const CLOSE = "Закрыть";
const FAILURE_TEXT = "Не удалось сохранить выбор. Проверьте соединение и попробуйте ещё раз.";

const SAVED = { data: { ok: true } } as SaveResult;
const SERVER_ERROR = { serverError: "x" } as SaveResult;
const VALIDATION_ERRORS = { validationErrors: { formErrors: [], fieldErrors: {} } } as SaveResult;

/** A save that stays in flight until the test settles it. */
function holdSave() {
  let settle: (result: SaveResult) => void = () => {};
  const pending = new Promise<SaveResult>((resolve) => (settle = resolve));
  vi.mocked(saveConsentAction).mockReturnValueOnce(pending);
  return (result: SaveResult) => settle(result);
}

function button(name: string) {
  return screen.getByRole("button", { name });
}

/** Enabled again means the transition has settled, so a failure alert would already show. */
async function waitForSettled() {
  await vi.waitFor(() => expect(button(ACCEPT_ALL)).toBeEnabled());
}

describe("CookieConsentPanel", () => {
  beforeEach(() => {
    navigation.pathname = "/";
    vi.mocked(saveConsentAction).mockResolvedValue(SAVED);
  });

  afterEach(() => {
    vi.resetAllMocks();
    vi.restoreAllMocks();
  });

  // implements FR-1 of add-cookie-consent
  it("is a region named by its heading, with the text, the privacy link and two primary buttons", () => {
    render(<CookieConsentPanel />);

    const panel = screen.getByRole("region", { name: TITLE });
    expect(panel).toHaveAttribute("id", CONSENT_PANEL_ID);
    expect(panel).toHaveAttribute("tabindex", "-1");
    expect(screen.getByRole("heading", { name: TITLE })).toBeVisible();
    expect(screen.getByText(TEXT)).toBeVisible();
    expect(screen.getByRole("link", { name: "Политика конфиденциальности" })).toHaveAttribute("href", "/privacy");
    expect(button(ACCEPT_ALL)).toHaveClass("primary");
    expect(button(NECESSARY_ONLY)).toHaveClass("primary");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(saveConsentAction).not.toHaveBeenCalled();
  });

  // implements FR-14 of ui-polish-and-theme-switcher
  it("leaves the privacy link out on the privacy page and keeps the text and both answers", () => {
    navigation.pathname = "/privacy";
    render(<CookieConsentPanel />);

    expect(screen.queryByRole("link", { name: "Политика конфиденциальности" })).not.toBeInTheDocument();
    expect(screen.getByText(TEXT)).toBeVisible();
    expect(button(ACCEPT_ALL)).toBeVisible();
    expect(button(NECESSARY_ONLY)).toBeVisible();
  });

  // implements FR-14 of ui-polish-and-theme-switcher
  it("shows the privacy link on any other page, a lookalike path included", () => {
    navigation.pathname = "/privacy-notes";
    render(<CookieConsentPanel />);

    expect(screen.getByRole("link", { name: "Политика конфиденциальности" })).toHaveAttribute("href", "/privacy");
  });

  // implements FR-6 of responsive-header-and-layout-polish
  it("lays out its column and text block through its stylesheet", () => {
    render(<CookieConsentPanel />);

    const panel = screen.getByRole("region", { name: TITLE });
    expect(panel.firstElementChild).toHaveClass("column");
    expect(screen.getByText(TEXT).parentElement).toHaveClass("text");
    expect(screen.getByText(TEXT).parentElement?.parentElement).toHaveClass("layout");
  });

  // implements FR-2 of add-cookie-consent
  it.each([
    [ACCEPT_ALL, CONSENT_CHOICE.all],
    [NECESSARY_ONLY, CONSENT_CHOICE.necessary],
  ])("saves the answer behind «%s» and shows no alert", async (name, choice) => {
    render(<CookieConsentPanel />);

    fireEvent.click(button(name));
    await waitForSettled();

    expect(saveConsentAction).toHaveBeenCalledExactlyOnceWith({ choice });
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // implements FR-2 of add-cookie-consent
  it("moves no focus after a first-visit answer", async () => {
    const focus = vi.spyOn(HTMLElement.prototype, "focus");
    render(<CookieConsentPanel />);

    // fireEvent, since a user-event click focuses the button itself.
    fireEvent.click(button(ACCEPT_ALL));
    await waitForSettled();

    expect(focus).not.toHaveBeenCalled();
  });

  // implements FR-5 of add-cookie-consent
  it("disables both buttons and marks itself busy while the save runs", async () => {
    const settle = holdSave();
    render(<CookieConsentPanel />);

    fireEvent.click(button(ACCEPT_ALL));

    expect(button(ACCEPT_ALL)).toBeDisabled();
    expect(button(NECESSARY_ONLY)).toBeDisabled();
    expect(screen.getByRole("region", { name: TITLE })).toHaveAttribute("aria-busy", "true");
    settle(SAVED);
    await waitForSettled();
    expect(screen.getByRole("region", { name: TITLE })).toHaveAttribute("aria-busy", "false");
  });

  // implements FR-5 of responsive-header-and-layout-polish
  it("puts the failed-save alert at the top of the panel, above the heading", async () => {
    vi.mocked(saveConsentAction).mockResolvedValue(SERVER_ERROR);
    render(<CookieConsentPanel />);

    fireEvent.click(button(ACCEPT_ALL));
    const alert = await screen.findByRole("alert");

    const heading = screen.getByRole("heading", { name: TITLE });
    const order = alert.compareDocumentPosition(heading);
    expect(order & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  });

  // implements FR-5 of add-cookie-consent
  it("keeps the panel with the alert and reports a rejected call", async () => {
    const lost = new TypeError("Failed to fetch");
    vi.mocked(saveConsentAction).mockRejectedValue(lost);
    render(<CookieConsentPanel />);

    fireEvent.click(button(ACCEPT_ALL));
    await waitForSettled();

    expect(screen.getByRole("alert")).toHaveTextContent(FAILURE_TEXT);
    expect(button(NECESSARY_ONLY)).toBeEnabled();
    expect(reportRejectedCall).toHaveBeenCalledExactlyOnceWith("[cookie-consent] save call rejected", lost);
  });

  // implements FR-5 of add-cookie-consent
  it.each([
    ["a serverError", SERVER_ERROR],
    ["validationErrors", VALIDATION_ERRORS],
    ["no result at all", {} as SaveResult],
  ])("treats %s as a failure and reports nothing from the browser", async (_label, result) => {
    vi.mocked(saveConsentAction).mockResolvedValue(result);
    render(<CookieConsentPanel />);

    fireEvent.click(button(NECESSARY_ONLY));
    await waitForSettled();

    expect(screen.getByRole("alert")).toHaveTextContent(FAILURE_TEXT);
    expect(reportRejectedCall).not.toHaveBeenCalled();
  });

  // implements FR-5 of add-cookie-consent
  it("removes the alert when a retry starts and shows it again only if that fails", async () => {
    vi.mocked(saveConsentAction).mockResolvedValueOnce(SERVER_ERROR);
    render(<CookieConsentPanel />);
    fireEvent.click(button(ACCEPT_ALL));
    await screen.findByRole("alert");
    await waitForSettled();

    const settleFailure = holdSave();
    fireEvent.click(button(ACCEPT_ALL));
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    settleFailure(SERVER_ERROR);
    expect(await screen.findByRole("alert")).toHaveTextContent(FAILURE_TEXT);
    await waitForSettled();

    fireEvent.click(button(ACCEPT_ALL));
    await waitForSettled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  describe("close button", () => {
    // implements FR-5 of ui-polish-and-theme-switcher
    it("saves the necessary-only answer", async () => {
      render(<CookieConsentPanel />);

      fireEvent.click(button(CLOSE));
      await waitForSettled();

      expect(saveConsentAction).toHaveBeenCalledExactlyOnceWith({ choice: CONSENT_CHOICE.necessary });
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    // implements FR-5 of ui-polish-and-theme-switcher
    it("comes after both answers in tab order and saves on Enter", async () => {
      const user = userEvent.setup();
      render(<CookieConsentPanel />);

      await user.tab();
      expect(screen.getByRole("link", { name: "Политика конфиденциальности" })).toHaveFocus();
      await user.tab();
      expect(button(ACCEPT_ALL)).toHaveFocus();
      await user.tab();
      expect(button(NECESSARY_ONLY)).toHaveFocus();
      await user.tab();
      expect(button(CLOSE)).toHaveFocus();
      await user.keyboard("{Enter}");

      expect(saveConsentAction).toHaveBeenCalledExactlyOnceWith({ choice: CONSENT_CHOICE.necessary });
    });

    // implements FR-5 of ui-polish-and-theme-switcher
    it("is an icon button whose mark is hidden from assistive technology", () => {
      render(<CookieConsentPanel />);

      expect(button(CLOSE).textContent).toBe("×");
      expect(button(CLOSE).firstElementChild).toHaveAttribute("aria-hidden", "true");
    });

    // implements FR-5 of ui-polish-and-theme-switcher
    it.each([
      ["a server error", SERVER_ERROR],
      ["a rejected call", new TypeError("Failed to fetch")],
    ])("shows the alert after %s and enables all three buttons again", async (_label, failure) => {
      if (failure instanceof Error) vi.mocked(saveConsentAction).mockRejectedValue(failure);
      else vi.mocked(saveConsentAction).mockResolvedValue(failure);
      render(<CookieConsentPanel />);

      fireEvent.click(button(CLOSE));
      await waitForSettled();

      expect(screen.getByRole("alert")).toHaveTextContent(FAILURE_TEXT);
      expect(button(ACCEPT_ALL)).toBeEnabled();
      expect(button(NECESSARY_ONLY)).toBeEnabled();
      expect(button(CLOSE)).toBeEnabled();
    });

    // implements FR-5 of ui-polish-and-theme-switcher
    it("is disabled with the answers while the save runs", async () => {
      const settle = holdSave();
      render(<CookieConsentPanel />);

      fireEvent.click(button(CLOSE));

      expect(button(CLOSE)).toBeDisabled();
      expect(button(ACCEPT_ALL)).toBeDisabled();
      settle(SAVED);
      await waitForSettled();
    });

    // implements FR-5 of ui-polish-and-theme-switcher
    it("moves no focus after a first-visit close", async () => {
      const focus = vi.spyOn(HTMLElement.prototype, "focus");
      render(<CookieConsentPanel />);

      fireEvent.click(button(CLOSE));
      await waitForSettled();

      expect(focus).not.toHaveBeenCalled();
    });

    // implements FR-5 of ui-polish-and-theme-switcher
    it("sends focus back to the footer's settings button when the panel was reached from it", async () => {
      render(
        <>
          <CookieConsentPanel />
          <button id={CONSENT_SETTINGS_BUTTON_ID}>Настройки cookie</button>
        </>,
      );
      screen.getByRole("region", { name: TITLE }).dataset.reachedFromSettings = "true";

      fireEvent.click(button(CLOSE));
      await waitForSettled();

      expect(screen.getByRole("button", { name: "Настройки cookie" })).toHaveFocus();
    });
  });

  // implements FR-4 of ui-polish-and-theme-switcher
  it("stays busy for the whole slide when the save is faster, and settles at its end", async () => {
    vi.useFakeTimers();
    try {
      render(<CookieConsentPanel />);
      const panel = screen.getByRole("region", { name: TITLE });
      panel.style.transitionDuration = "0.3s";

      fireEvent.click(button(NECESSARY_ONLY));
      await vi.advanceTimersByTimeAsync(299);
      expect(saveConsentAction).toHaveBeenCalledOnce();
      expect(panel).toHaveAttribute("aria-busy", "true");

      await vi.advanceTimersByTimeAsync(1);
      expect(panel).toHaveAttribute("aria-busy", "false");
    } finally {
      vi.useRealTimers();
    }
  });

  // implements FR-4 of ui-polish-and-theme-switcher
  it("is marked busy while the save runs, which is what slides it away, and not busy once a failed save ends", async () => {
    const settle = holdSave();
    render(<CookieConsentPanel />);
    const panel = screen.getByRole("region", { name: TITLE });
    expect(panel).toHaveAttribute("aria-busy", "false");

    fireEvent.click(button(NECESSARY_ONLY));
    expect(panel).toHaveAttribute("aria-busy", "true");
    settle(SERVER_ERROR);
    await screen.findByRole("alert");
    await waitForSettled();

    expect(panel).toHaveAttribute("aria-busy", "false");
  });
});
