import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import LoginPage from "../(public)/login/page";
import SignUpPage from "../(public)/signup/page";

const received = vi.hoisted(() => ({ errors: [] as Promise<unknown>[] }));

// The feature components are stand-ins: this test only pins what each route composes, in which order, and
// that both password and Google parts read the same `error` param.
vi.mock("@/features/auth", () => ({
  SignInPanel: ({ error }: { error: Promise<unknown> }) => {
    received.errors.push(error);
    return <section>password form</section>;
  },
  SignUpPanel: () => <section>password form</section>,
  GoogleSignInPanel: ({ from, error }: { from: string; error: Promise<unknown> }) => {
    received.errors.push(error);
    return <section>google panel {from}</section>;
  },
  getLoginPageMetadata: () => ({}),
  getSignupPageMetadata: () => ({}),
}));

const NO_PARAMS = Promise.resolve({});

function sectionTexts(): (string | null)[] {
  const main = screen.getByRole("main");
  return Array.from(main.querySelectorAll("section")).map((section) => section.textContent);
}

describe("auth route pages", () => {
  afterEach(() => vi.unstubAllEnvs());

  // implements FR-6 of responsive-header-and-layout-polish
  it.each([
    ["/login", LoginPage],
    ["/signup", SignUpPage],
  ])("centres the narrow form of %s in the page column", (_path, Page) => {
    render(<Page params={NO_PARAMS} searchParams={NO_PARAMS} />);

    const form = screen.getByRole("heading", { level: 1 }).parentElement;
    expect(form).toHaveClass("mx-auto", "max-w-sm");
    expect(form?.parentElement).toHaveClass("max-w-measure-text");
  });

  // implements FR-2, FR-3 of email-delivery-flag
  it.each([
    ["/login", LoginPage, "false", true],
    ["/login", LoginPage, "true", false],
    ["/signup", SignUpPage, "false", true],
    ["/signup", SignUpPage, "true", false],
  ])("centres the text of %s only with Google alone (case %#)", (_path, Page, flag, isCentred) => {
    vi.stubEnv("EMAIL_DELIVERY_ENABLED", flag);

    render(<Page params={NO_PARAMS} searchParams={NO_PARAMS} />);

    const column = screen.getByRole("heading", { level: 1 }).parentElement;
    expect(column?.classList.contains("text-center")).toBe(isCentred);
  });

  // implements FR-1 of add-supabase-auth, design D6 of google-sign-in: the Google widget sits under the password form
  it("puts the Google panel for sign-in below the password form on /login, both reading ?error", async () => {
    received.errors = [];
    const searchParams = Promise.resolve({ error: "google-blocked" });

    render(<LoginPage params={NO_PARAMS} searchParams={searchParams} />);

    expect(sectionTexts()).toEqual(["password form", "google panel sign-in"]);
    const errors = await Promise.all(received.errors);
    expect(errors).toEqual(["google-blocked", "google-blocked"]);
  });

  // implements FR-3 of add-supabase-auth, design D6 of google-sign-in
  it("puts the Google panel for sign-up below the password form on /signup, reading ?error", async () => {
    received.errors = [];
    const searchParams = Promise.resolve({ error: "google-cancelled" });

    render(<SignUpPage params={NO_PARAMS} searchParams={searchParams} />);

    expect(sectionTexts()).toEqual(["password form", "google panel sign-up"]);
    const errors = await Promise.all(received.errors);
    expect(errors).toEqual(["google-cancelled"]);
  });
});
