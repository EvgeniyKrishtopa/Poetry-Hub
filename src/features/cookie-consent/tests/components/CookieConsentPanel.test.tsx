import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";

import { saveConsentAction } from "../../actions/cookie-consent.actions";
import { CookieConsentPanel } from "../../components/CookieConsentPanel/CookieConsentPanel";
import { CONSENT_CHOICE, CONSENT_PANEL_ID } from "../../model/cookie-consent.constants";

vi.mock("../../actions/cookie-consent.actions", () => ({ saveConsentAction: vi.fn() }));
vi.mock("@/shared/lib/error-reporting/report-rejected-call", () => ({ reportRejectedCall: vi.fn() }));

type SaveResult = Awaited<ReturnType<typeof saveConsentAction>>;

const TITLE = "Файлы cookie";
const TEXT =
  "Мы используем cookie. Необходимые нужны для входа в аккаунт и защиты сайта и работают всегда. Аналитические помогают понять, как читают сайт, и включаются только с вашего разрешения.";
const ACCEPT_ALL = "Принять все";
const NECESSARY_ONLY = "Только необходимые";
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

/** A browser drops the focus of a button that gets disabled; jsdom keeps it, and ignores blur() on one. */
function dropFocusToBody() {
  const sink = document.createElement("input");
  document.body.append(sink);
  sink.focus();
  sink.remove();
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
  it.each([ACCEPT_ALL, NECESSARY_ONLY])("gives «%s» back the focus the disabled button dropped, after a failure", async (name) => {
    const settle = holdSave();
    render(<CookieConsentPanel />);
    button(name).focus();
    fireEvent.click(button(name));
    dropFocusToBody();

    expect(document.body).toHaveFocus();
    settle(SERVER_ERROR);
    await waitForSettled();

    expect(button(name)).toHaveFocus();
  });

  // implements FR-5 of add-cookie-consent
  it("leaves the focus where the visitor moved it while the failing save ran", async () => {
    const settle = holdSave();
    render(<CookieConsentPanel />);
    fireEvent.click(button(ACCEPT_ALL));
    const link = screen.getByRole("link", { name: "Политика конфиденциальности" });
    link.focus();

    settle(SERVER_ERROR);
    await waitForSettled();

    expect(link).toHaveFocus();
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
});
