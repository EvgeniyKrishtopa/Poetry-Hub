import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";

import { SiteHeader } from "@/features/site-header";
import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";
import { HeaderMenuContext } from "@/shared/lib/header-menu/header-menu-context";
import { useLeaveBlock } from "@/shared/lib/leave-guard/leave-block.store";
import { LEAVE_ANSWER, type LeaveAnswer } from "@/shared/lib/leave-guard/leave-guard.constants";

import { signOutAction } from "../../actions/auth.actions";
import { SignOutButton } from "../../components/SignOutButton/SignOutButton";

vi.mock("next/navigation", () => ({ usePathname: () => "/" }));
vi.mock("../../actions/auth.actions", () => ({ signOutAction: vi.fn() }));
vi.mock("@/shared/lib/error-reporting/report-rejected-call", () => ({ reportRejectedCall: vi.fn() }));

type SignOutResult = Awaited<ReturnType<typeof signOutAction>>;

const FAILURE_TEXT = "Не удалось выйти. Попробуйте ещё раз.";

describe("SignOutButton", () => {
  afterEach(() => {
    vi.clearAllMocks();
    useLeaveBlock.getState().setAskToLeave(null);
  });

  // implements FR-4 of remove-browser-session-read
  it("calls the action and shows no alert when sign-out succeeds", async () => {
    let settle: (result: SignOutResult) => void = () => {};
    vi.mocked(signOutAction).mockReturnValue(new Promise((resolve) => (settle = resolve)));
    render(<SignOutButton />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Выйти" }));
    expect(screen.getByRole("button", { name: "Выйти" })).toBeDisabled();
    settle({ data: { ok: true } } as SignOutResult);

    // Enabled again means the transition has settled, so a failure alert would already show.
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Выйти" })).toBeEnabled());
    expect(signOutAction).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  // implements FR-5 of add-feedback-color-tokens
  it.each<[string, () => void]>([
    ["ok: false", () => vi.mocked(signOutAction).mockResolvedValue({ data: { ok: false } } as SignOutResult)],
    ["a serverError", () => vi.mocked(signOutAction).mockResolvedValue({ serverError: "x" } as SignOutResult)],
    ["a rejected call", () => vi.mocked(signOutAction).mockRejectedValue(new TypeError("Failed to fetch"))],
  ])("keeps Sign out and shows the failure inline in danger when sign-out returns %s", async (_label, arrange) => {
    arrange();
    render(<SignOutButton />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Выйти" }));

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent(FAILURE_TEXT);
    expect(alert).toHaveClass("text-danger");
    expect(alert.tagName).toBe("P");
    expect(screen.getByRole("button", { name: "Выйти" })).toBeEnabled();
  });

  // implements FR-19 of pre-deploy-security-hardening: a rejected sign-out is reported once
  it("reports a rejected call once", async () => {
    const lost = new TypeError("Failed to fetch");
    vi.mocked(signOutAction).mockRejectedValue(lost);
    render(<SignOutButton />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Выйти" }));

    await screen.findByRole("alert");
    expect(reportRejectedCall).toHaveBeenCalledExactlyOnceWith("[auth] sign out call rejected", lost);
  });

  it("disables Sign out while the sign-out is pending", async () => {
    let settle: (result: SignOutResult) => void = () => {};
    vi.mocked(signOutAction).mockReturnValue(new Promise((resolve) => (settle = resolve)));
    render(<SignOutButton />);

    await userEvent.setup().click(screen.getByRole("button", { name: "Выйти" }));

    expect(screen.getByRole("button", { name: "Выйти" })).toBeDisabled();
    // React entangles pending async transitions, so a never-settling one would keep later tests pending.
    settle({ data: { ok: true } } as SignOutResult);
    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Выйти" })).toBeEnabled());
  });

  describe("while an edit form has unsaved changes", () => {
    /** A page guard whose question the test answers as the author would. */
    function guardWithQuestion() {
      let answer: (value: LeaveAnswer) => void = () => {};
      const askToLeave = vi.fn(() => new Promise<LeaveAnswer>((resolve) => (answer = resolve)));
      useLeaveBlock.getState().setAskToLeave(askToLeave);
      return { askToLeave, answer: (value: LeaveAnswer) => answer(value) };
    }

    // implements FR-13 of edit-poem for sign-out
    it("asks the page first and keeps the button enabled while the question is open", async () => {
      const guard = guardWithQuestion();
      render(<SignOutButton />);

      await userEvent.setup().click(screen.getByRole("button", { name: "Выйти" }));

      expect(guard.askToLeave).toHaveBeenCalledTimes(1);
      expect(signOutAction).not.toHaveBeenCalled();
      expect(screen.getByRole("button", { name: "Выйти" })).toBeEnabled();
    });

    // implements FR-13, NFR-4 of edit-poem
    it("sends nothing and puts focus back on «Выйти» when the author stays", async () => {
      const guard = guardWithQuestion();
      render(<SignOutButton />);
      const elsewhere = document.createElement("button");
      document.body.append(elsewhere);

      await userEvent.setup().click(screen.getByRole("button", { name: "Выйти" }));
      elsewhere.focus();
      guard.answer(LEAVE_ANSWER.stay);

      await vi.waitFor(() => expect(screen.getByRole("button", { name: "Выйти" })).toHaveFocus());
      expect(signOutAction).not.toHaveBeenCalled();
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
      elsewhere.remove();
    });

    it("sends nothing and leaves focus alone when the page dismisses the question", async () => {
      const guard = guardWithQuestion();
      render(<SignOutButton />);
      const elsewhere = document.createElement("button");
      document.body.append(elsewhere);

      await userEvent.setup().click(screen.getByRole("button", { name: "Выйти" }));
      elsewhere.focus();
      guard.answer(LEAVE_ANSWER.dismissed);
      // Let the answer travel through the wrapper; a wrong focus() would have run by then.
      await new Promise((resolve) => setTimeout(resolve, 0));

      expect(elsewhere).toHaveFocus();
      expect(signOutAction).not.toHaveBeenCalled();
      elsewhere.remove();
    });

    it("signs out once after the author confirms", async () => {
      vi.mocked(signOutAction).mockResolvedValue({ data: { ok: true } } as SignOutResult);
      const guard = guardWithQuestion();
      render(<SignOutButton />);

      await userEvent.setup().click(screen.getByRole("button", { name: "Выйти" }));
      guard.answer(LEAVE_ANSWER.leave);

      await vi.waitFor(() => expect(signOutAction).toHaveBeenCalledTimes(1));
      await vi.waitFor(() => expect(screen.getByRole("button", { name: "Выйти" })).toBeEnabled());
    });

    it("shows the usual failure when the confirmed sign-out fails", async () => {
      vi.mocked(signOutAction).mockResolvedValue({ data: { ok: false } } as SignOutResult);
      const guard = guardWithQuestion();
      render(<SignOutButton />);

      await userEvent.setup().click(screen.getByRole("button", { name: "Выйти" }));
      guard.answer(LEAVE_ANSWER.leave);

      expect(await screen.findByRole("alert")).toHaveTextContent(FAILURE_TEXT);
      // The alert renders before the transition settles, so the button re-enables a moment later.
      await vi.waitFor(() => expect(screen.getByRole("button", { name: "Выйти" })).toBeEnabled());
    });
  });

  describe("inside the header menu", () => {
    function renderInMenu() {
      const closeMenu = vi.fn();
      const errorSlot = document.createElement("div");
      document.body.append(errorSlot);
      const view = render(
        <HeaderMenuContext value={{ closeMenu, errorSlot }}>
          <SignOutButton />
        </HeaderMenuContext>,
      );
      return { closeMenu, errorSlot, ...view };
    }

    afterEach(() => {
      document.body.replaceChildren();
    });

    // implements FR-3 of responsive-header-and-layout-polish
    it("closes the menu after a successful sign-out", async () => {
      vi.mocked(signOutAction).mockResolvedValue({ data: { ok: true } } as SignOutResult);
      const menu = renderInMenu();

      await userEvent.setup().click(screen.getByRole("button", { name: "Выйти" }));

      await vi.waitFor(() => expect(menu.closeMenu).toHaveBeenCalledTimes(1));
      expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    });

    // implements FR-3 of responsive-header-and-layout-polish
    it("leaves the menu open on a failure and shows it in the menu's slot", async () => {
      vi.mocked(signOutAction).mockResolvedValue({ data: { ok: false } } as SignOutResult);
      const menu = renderInMenu();

      await userEvent.setup().click(screen.getByRole("button", { name: "Выйти" }));

      const alert = await screen.findByRole("alert");
      expect(alert).toHaveTextContent(FAILURE_TEXT);
      expect(menu.errorSlot).toContainElement(alert);
      expect(menu.container).not.toContainElement(alert);
      expect(menu.closeMenu).not.toHaveBeenCalled();
    });

    // implements FR-4 of responsive-header-and-layout-polish
    it("neither signs out nor closes the menu when the author stays", async () => {
      useLeaveBlock.getState().setAskToLeave(() => Promise.resolve(LEAVE_ANSWER.stay));
      const menu = renderInMenu();

      await userEvent.setup().click(screen.getByRole("button", { name: "Выйти" }));

      await vi.waitFor(() => expect(screen.getByRole("button", { name: "Выйти" })).toHaveFocus());
      expect(signOutAction).not.toHaveBeenCalled();
      expect(menu.closeMenu).not.toHaveBeenCalled();
    });
  });

  // implements FR-4 of responsive-header-and-layout-polish: with the real header menu
  it("keeps the header menu open and «Выйти» focused when the author stays", async () => {
    // As a dialog does, the question takes the focus away before it is answered.
    useLeaveBlock.getState().setAskToLeave(() => {
      const focused = document.activeElement as HTMLElement;
      focused.blur();
      return Promise.resolve(LEAVE_ANSWER.stay);
    });
    const user = userEvent.setup();
    render(
      <SiteHeader>
        <SignOutButton />
      </SiteHeader>,
    );
    const menuButton = screen.getByRole("button", { name: "Меню" });
    await user.click(menuButton);

    await user.click(screen.getByRole("button", { name: "Выйти" }));

    await vi.waitFor(() => expect(screen.getByRole("button", { name: "Выйти" })).toHaveFocus());
    expect(menuButton).toHaveAttribute("aria-expanded", "true");
    expect(signOutAction).not.toHaveBeenCalled();
  });

  it("clears the alert when a retry succeeds", async () => {
    vi.mocked(signOutAction)
      .mockResolvedValueOnce({ data: { ok: false } } as SignOutResult)
      .mockResolvedValueOnce({ data: { ok: true } } as SignOutResult);
    render(<SignOutButton />);
    const user = userEvent.setup();

    await user.click(screen.getByRole("button", { name: "Выйти" }));
    expect(await screen.findByRole("alert")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Выйти" }));

    await vi.waitFor(() => expect(screen.queryByRole("alert")).not.toBeInTheDocument());
    expect(signOutAction).toHaveBeenCalledTimes(2);
  });
});
