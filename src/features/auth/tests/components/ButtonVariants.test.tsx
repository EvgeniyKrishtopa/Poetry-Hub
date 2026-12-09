import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { installFakeTurnstile } from "@/shared/ui/tests/fake-turnstile";

import { GoogleSignInButton } from "../../components/GoogleSignInButton/GoogleSignInButton";
import { SignInForm } from "../../components/SignInForm/SignInForm";
import { SignUpForm } from "../../components/SignUpForm/SignUpForm";
import { GOOGLE_BUTTON_LABEL } from "../../model/auth-messages";

vi.mock("../../actions/auth.actions", () => ({
  signInAction: vi.fn(),
  signUpAction: vi.fn(),
  startGoogleSignInAction: vi.fn(),
}));
vi.mock("@/shared/lib/network/use-connection", () => ({
  useConnection: () => ({ status: "online", isOnline: true }),
}));

installFakeTurnstile();

describe("auth button variants", () => {
  // implements FR-8 of vintage-design-upgrade (interaction-styling)
  it("draws the Google sign-in button as an outline button", () => {
    render(<GoogleSignInButton from="sign-in" />);

    expect(screen.getByRole("button", { name: GOOGLE_BUTTON_LABEL["sign-in"] })).toHaveClass("button", "outline");
  });

  // implements FR-9 of vintage-design-upgrade (interaction-styling)
  it("draws the sign-up submit as a copper button", () => {
    render(<SignUpForm />);

    expect(screen.getByRole("button", { name: "Зарегистрироваться" })).toHaveClass("button", "copper");
  });

  // implements FR-9 of vintage-design-upgrade (interaction-styling): an ordinary action stays primary
  it("keeps the sign-in submit primary", () => {
    render(<SignInForm />);

    expect(screen.getByRole("button", { name: "Войти" })).toHaveClass("button", "primary");
  });
});
