import { render, screen } from "@testing-library/react";
import { Suspense, type ReactElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useSessionExpiredNotice } from "@/shared/lib/one-time-notice/session-expired-notice.store";

import { GoogleSignInButtonWithError } from "../../components/GoogleSignInButtonWithError/GoogleSignInButtonWithError";
import { GoogleSignInPanel } from "../../components/GoogleSignInPanel/GoogleSignInPanel";
import { SignInPanel } from "../../components/SignInPanel/SignInPanel";
import { SignUpForm } from "../../components/SignUpForm/SignUpForm";
import { SignUpPanel } from "../../components/SignUpPanel/SignUpPanel";
import { GOOGLE_BUTTON_LABEL, GOOGLE_CANCELLED_MESSAGE } from "../../model/auth-messages";
import type { GoogleFlow } from "../../model/auth.types";

vi.mock("../../actions/auth.actions", () => ({ signInAction: vi.fn(), startGoogleSignInAction: vi.fn() }));

const FLOWS: readonly GoogleFlow[] = ["sign-in", "sign-up"];

interface BoundaryProps {
  readonly fallback: ReactElement;
  readonly children: ReactElement<Record<string, unknown>>;
}

// An async Server Component can't render in jsdom, so these check the tree the panel returns.
function googleBoundary(from: GoogleFlow, error: string | undefined): BoundaryProps {
  const panel = GoogleSignInPanel({ from, error: Promise.resolve(error) });
  expect(panel.type).toBe(Suspense);
  return panel.props as BoundaryProps;
}

function expectOnlyGoogleButton(from: GoogleFlow): void {
  expect(screen.getAllByRole("button")).toEqual([screen.getByRole("button", { name: GOOGLE_BUTTON_LABEL[from] })]);
  expect(screen.queryByRole("textbox")).not.toBeInTheDocument();
  expect(screen.queryByRole("link")).not.toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
}

beforeEach(() => {
  vi.stubEnv("EMAIL_DELIVERY_ENABLED", "false");
});

afterEach(() => {
  vi.unstubAllEnvs();
  useSessionExpiredNotice.getState().clearSessionExpired();
});

describe("sign-in and sign-up panels with email delivery off", () => {
  // implements FR-2 of email-delivery-flag: no password form, so no alert or recovery offer for an email link either
  it.each([undefined, "recovery-failed", "confirm-failed"])("/login renders no form for the error %j", (error) => {
    const { container } = render(<SignInPanel error={Promise.resolve(error)} />);

    expect(container).toBeEmptyDOMElement();
  });

  // implements FR-2 of email-delivery-flag
  it("/login still shows the session-expired notice", () => {
    useSessionExpiredNotice.setState({ expired: true });

    render(<SignInPanel error={Promise.resolve(undefined)} />);

    expect(screen.getByText("Сессия истекла. Войдите снова.")).toBeInTheDocument();
  });

  // implements FR-3 of email-delivery-flag
  it("/signup renders no form", () => {
    expect(SignUpPanel()).toBeNull();
  });

  // implements FR-7 of email-delivery-flag
  it("/signup keeps its form when email delivery is on", () => {
    vi.stubEnv("EMAIL_DELIVERY_ENABLED", "true");

    expect(SignUpPanel()?.type).toBe(SignUpForm);
  });

  // implements FR-2, FR-3 of email-delivery-flag: no separator, hint or link; the button is the primary way in
  it.each(FLOWS)("leaves only the centred primary Google button on the %s page", (from) => {
    const { fallback } = googleBoundary(from, undefined);

    const { container } = render(fallback);

    expectOnlyGoogleButton(from);
    expect(screen.getByRole("button")).toHaveClass("primary", "self-center");
    expect(container.textContent).toBe(GOOGLE_BUTTON_LABEL[from]);
  });

  // implements FR-2 of email-delivery-flag
  it("still shows the Google notice the address asks for", async () => {
    const { children } = googleBoundary("sign-in", "google-cancelled");
    expect(children.type).toBe(GoogleSignInButtonWithError);
    const resolved = await GoogleSignInButtonWithError(children.props as unknown as Parameters<typeof GoogleSignInButtonWithError>[0]);

    render(resolved);

    expect(screen.getByRole("alert")).toHaveTextContent(GOOGLE_CANCELLED_MESSAGE);
    expect(screen.getByRole("button", { name: GOOGLE_BUTTON_LABEL["sign-in"] })).toHaveClass("primary", "self-center");
  });
});
