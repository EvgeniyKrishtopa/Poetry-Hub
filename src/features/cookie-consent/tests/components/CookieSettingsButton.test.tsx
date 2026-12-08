import { act, fireEvent, render, screen } from "@testing-library/react";
import { useState, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";

import { resetConsentAction, saveConsentAction } from "../../actions/cookie-consent.actions";
import { CookieConsentPanel } from "../../components/CookieConsentPanel/CookieConsentPanel";
import { CookieSettingsButton } from "../../components/CookieSettingsButton/CookieSettingsButton";

vi.mock("../../actions/cookie-consent.actions", () => ({ resetConsentAction: vi.fn(), saveConsentAction: vi.fn() }));
vi.mock("@/shared/lib/error-reporting/report-rejected-call", () => ({ reportRejectedCall: vi.fn() }));

type ResetResult = Awaited<ReturnType<typeof resetConsentAction>>;

const SETTINGS = "Настройки cookie";
const ACCEPT_ALL = "Принять все";
const PANEL_NAME = "Файлы cookie";
const FAILURE_TEXT = "Не удалось сохранить выбор. Проверьте соединение и попробуйте ещё раз.";
const LINK_CLASS = "footer-link";

const DONE = { data: { ok: true } } as ResetResult;
const SERVER_ERROR = { serverError: "x" } as ResetResult;

/** Stands in for the server's re-render: a done reset shows the panel, a done save removes it. */
function Page({ answered }: { readonly answered: boolean }): ReactElement {
  const [panelShown, setPanelShown] = useState(!answered);
  vi.mocked(resetConsentAction).mockImplementation((async () => {
    setPanelShown(true);
    return DONE;
  }) as typeof resetConsentAction);
  vi.mocked(saveConsentAction).mockImplementation((async () => {
    setPanelShown(false);
    return DONE;
  }) as typeof saveConsentAction);

  return (
    <>
      <ul>
        <CookieSettingsButton triggerClassName={LINK_CLASS} />
      </ul>
      {panelShown && <CookieConsentPanel />}
    </>
  );
}

function renderButton() {
  render(
    <ul>
      <CookieSettingsButton triggerClassName={LINK_CLASS} />
    </ul>,
  );
}

/** A reset that stays in flight until the test settles it. */
function holdReset() {
  let settle: (result: ResetResult) => void = () => {};
  const pending = new Promise<ResetResult>((resolve) => (settle = resolve));
  vi.mocked(resetConsentAction).mockReturnValueOnce(pending);
  return (result: ResetResult) => settle(result);
}

function settingsButton() {
  return screen.getByRole("button", { name: SETTINGS });
}

function panel() {
  return screen.getByRole("region", { name: PANEL_NAME });
}

/** Enabled again means the transition has settled, so a failure alert would already show. */
async function waitForSettled() {
  await vi.waitFor(() => expect(settingsButton()).toBeEnabled());
}

describe("CookieSettingsButton", () => {
  beforeEach(() => {
    vi.mocked(resetConsentAction).mockResolvedValue(DONE);
  });

  afterEach(() => {
    vi.resetAllMocks();
  });

  // implements FR-4 of add-cookie-consent
  it("is a plain button with the given link class and no alert", () => {
    renderButton();

    expect(settingsButton()).toHaveAttribute("type", "button");
    expect(settingsButton()).toHaveClass(LINK_CLASS);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    expect(resetConsentAction).not.toHaveBeenCalled();
  });

  // implements FR-2, FR-4 of add-cookie-consent
  it("removes the answer, focuses the panel that reappears, and gets focus back after the new answer", async () => {
    render(<Page answered />);

    fireEvent.click(settingsButton());

    await vi.waitFor(() => expect(panel()).toHaveFocus());
    expect(resetConsentAction).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole("button", { name: ACCEPT_ALL }));
    await vi.waitFor(() => expect(settingsButton()).toHaveFocus());
    expect(screen.queryByRole("region", { name: PANEL_NAME })).not.toBeInTheDocument();
  });

  // implements FR-2, FR-4 of add-cookie-consent
  it("only focuses a panel already on screen, and gets focus back after its answer", async () => {
    render(<Page answered={false} />);

    fireEvent.click(settingsButton());

    expect(panel()).toHaveFocus();
    expect(resetConsentAction).not.toHaveBeenCalled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: ACCEPT_ALL }));
    await vi.waitFor(() => expect(settingsButton()).toHaveFocus());
  });

  // implements FR-2 of add-cookie-consent
  it("gets focus back when it was used while the panel's save was still running", async () => {
    type SaveResult = Awaited<ReturnType<typeof saveConsentAction>>;
    let settle: (result: SaveResult) => void = () => {};
    const pending = new Promise<SaveResult>((resolve) => (settle = resolve));
    vi.mocked(saveConsentAction).mockReturnValueOnce(pending);
    render(
      <>
        <ul>
          <CookieSettingsButton triggerClassName={LINK_CLASS} />
        </ul>
        <CookieConsentPanel />
      </>,
    );
    fireEvent.click(screen.getByRole("button", { name: ACCEPT_ALL }));

    fireEvent.click(settingsButton());
    expect(panel()).toHaveFocus();
    await act(async () => settle({ data: { ok: true } } as SaveResult));

    await vi.waitFor(() => expect(settingsButton()).toHaveFocus());
    expect(resetConsentAction).not.toHaveBeenCalled();
  });

  // implements FR-2, FR-5 of add-cookie-consent
  it("gets focus back only once the answer is saved, not after a failed save", async () => {
    vi.mocked(saveConsentAction).mockResolvedValueOnce(SERVER_ERROR).mockResolvedValue(DONE);
    render(
      <>
        <ul>
          <CookieSettingsButton triggerClassName={LINK_CLASS} />
        </ul>
        <CookieConsentPanel />
      </>,
    );
    const accept = screen.getByRole("button", { name: ACCEPT_ALL });
    fireEvent.click(settingsButton());

    fireEvent.click(accept);
    await screen.findByRole("alert");
    await vi.waitFor(() => expect(accept).toBeEnabled());
    expect(settingsButton()).not.toHaveFocus();

    fireEvent.click(accept);
    await vi.waitFor(() => expect(settingsButton()).toHaveFocus());
  });

  // implements FR-2 of add-cookie-consent
  it("gets no focus after an answer to a panel it was not used for", async () => {
    render(<Page answered={false} />);

    fireEvent.click(screen.getByRole("button", { name: ACCEPT_ALL }));

    await vi.waitFor(() => expect(screen.queryByRole("region", { name: PANEL_NAME })).not.toBeInTheDocument());
    expect(settingsButton()).not.toHaveFocus();
  });

  // implements FR-5 of add-cookie-consent
  it("is disabled, busy and dimmed while the reset runs", async () => {
    const settle = holdReset();
    renderButton();

    fireEvent.click(settingsButton());

    expect(settingsButton()).toBeDisabled();
    expect(settingsButton()).toHaveAttribute("aria-busy", "true");
    expect(settingsButton()).toHaveClass("disabled:opacity-50");
    await act(async () => settle(DONE));
    await waitForSettled();
    expect(settingsButton()).toHaveAttribute("aria-busy", "false");
  });

  // implements FR-5 of add-cookie-consent
  it("shows the alert and reports a rejected call", async () => {
    const lost = new TypeError("Failed to fetch");
    vi.mocked(resetConsentAction).mockRejectedValue(lost);
    renderButton();

    fireEvent.click(settingsButton());
    await waitForSettled();

    expect(screen.getByRole("alert")).toHaveTextContent(FAILURE_TEXT);
    const buttonItem = settingsButton().closest("li");
    expect(buttonItem?.nextElementSibling).toContainElement(screen.getByRole("alert"));
    expect(reportRejectedCall).toHaveBeenCalledExactlyOnceWith("[cookie-consent] reset call rejected", lost);
  });

  // implements FR-3 of responsive-header-and-layout-polish
  it("gives the alert a row under all items, as wide as the two footer columns, capped only in the one-row footer", async () => {
    vi.mocked(resetConsentAction).mockResolvedValue(SERVER_ERROR);
    renderButton();

    fireEvent.click(settingsButton());
    const alert = await screen.findByRole("alert");

    const alertItem = alert.closest("li");
    expect(alertItem).toHaveClass("basis-full", "self-stretch");
    // Zero own width, then the full area: the long text wraps instead of widening the columns.
    expect(alertItem).toHaveClass("min-[26.25em]:col-span-2", "min-[26.25em]:w-0", "min-[26.25em]:min-w-full");
    expect(alertItem).toHaveClass("min-[56.25em]:w-auto", "min-[56.25em]:justify-end");
    expect(alert).toHaveClass("w-full", "min-[56.25em]:max-w-95");
  });

  // implements FR-5 of add-cookie-consent
  it.each([
    ["a serverError", SERVER_ERROR],
    ["no result at all", {} as ResetResult],
  ])("treats %s as a failure and reports nothing from the browser", async (_label, result) => {
    vi.mocked(resetConsentAction).mockResolvedValue(result);
    renderButton();

    fireEvent.click(settingsButton());
    await waitForSettled();

    expect(screen.getByRole("alert")).toHaveTextContent(FAILURE_TEXT);
    expect(reportRejectedCall).not.toHaveBeenCalled();
  });

  // implements FR-5 of add-cookie-consent
  it("removes the alert when a retry starts and shows it again only if that fails", async () => {
    vi.mocked(resetConsentAction).mockResolvedValueOnce(SERVER_ERROR);
    renderButton();
    fireEvent.click(settingsButton());
    await screen.findByRole("alert");
    await waitForSettled();

    const settle = holdReset();
    fireEvent.click(settingsButton());
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    await act(async () => settle(SERVER_ERROR));
    expect(await screen.findByRole("alert")).toHaveTextContent(FAILURE_TEXT);
    await waitForSettled();

    fireEvent.click(settingsButton());
    await waitForSettled();
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });
});
