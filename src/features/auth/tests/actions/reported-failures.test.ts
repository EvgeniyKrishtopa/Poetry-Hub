// @vitest-environment node
import { AuthApiError, AuthRetryableFetchError, type SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";
import { SupabaseConfigError } from "@/shared/lib/supabase";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";

import {
  requestRecoveryAction,
  signInAction,
  signOutAction,
  signUpAction,
  startGoogleSignInAction,
  updatePasswordAction,
} from "../../actions/auth.actions";
import { consumePasswordResetAllowance } from "../../dal/password-reset-allowance";
import { checkRecoverySession } from "../../dal/recovery-check";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
vi.mock("@/shared/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));
vi.mock("../../dal/recovery-check", () => ({ checkRecoverySession: vi.fn() }));
vi.mock("../../dal/password-reset-allowance", () => ({ consumePasswordResetAllowance: vi.fn() }));
vi.mock("next/cache", () => ({ refresh: vi.fn() }));
vi.mock("next/navigation", () => ({ redirect: vi.fn() }));

const CREDENTIALS = { email: "reader@example.com", password: "Secret-password-1", captchaToken: "captcha-token-1" };
const RECOVERY_INPUT = { email: CREDENTIALS.email, captchaToken: CREDENTIALS.captchaToken };
const NEW_PASSWORD = "Correct-horse-battery-1";

const auth = {
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
  resetPasswordForEmail: vi.fn(),
  updateUser: vi.fn(),
  signOut: vi.fn(),
};

function refusal(code: string, status: number) {
  return { data: {}, error: new AuthApiError("refused", status, code) };
}

function expectReportedOnce(operation: string, code: string) {
  const line = `[auth] rate limited by supabase: operation=${operation} status=429 code=${code}`;
  expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith(line);
}

beforeEach(() => {
  vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth } as unknown as SupabaseClient);
  vi.mocked(checkRecoverySession).mockResolvedValue("recovery");
  vi.mocked(consumePasswordResetAllowance).mockResolvedValue("allowed");
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: Supabase's own rate limit and a failed Google start
describe("auth actions reach the error tracker", () => {
  it("reports a rate-limited sign-in once", async () => {
    auth.signInWithPassword.mockResolvedValue(refusal("over_request_rate_limit", 429));

    await signInAction(CREDENTIALS);

    expectReportedOnce("sign-in", "over_request_rate_limit");
  });

  it("reports a rate-limited sign-up once", async () => {
    auth.signUp.mockResolvedValue(refusal("over_request_rate_limit", 429));

    await signUpAction(CREDENTIALS);

    expectReportedOnce("sign-up", "over_request_rate_limit");
  });

  it("answers sent over the email send limit, and reports it once", async () => {
    auth.resetPasswordForEmail.mockResolvedValue(refusal("over_email_send_rate_limit", 429));

    const result = await requestRecoveryAction(RECOVERY_INPUT);

    expect(result.data).toEqual({ status: "sent" });
    expectReportedOnce("recovery-request", "over_email_send_rate_limit");
  });

  it("reports a rate-limited recovery request once", async () => {
    auth.resetPasswordForEmail.mockResolvedValue(refusal("over_request_rate_limit", 429));

    await requestRecoveryAction(RECOVERY_INPUT);

    expectReportedOnce("recovery-request", "over_request_rate_limit");
  });

  it("reports a rate-limited password change once", async () => {
    auth.updateUser.mockResolvedValue(refusal("over_request_rate_limit", 429));

    await updatePasswordAction({ password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD } as never);

    expectReportedOnce("update-password", "over_request_rate_limit");
  });

  it("reports nothing for the app's own password reset limit", async () => {
    vi.mocked(consumePasswordResetAllowance).mockResolvedValue("refused");

    await updatePasswordAction({ password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD } as never);

    expect(consumePasswordResetAllowance).toHaveBeenCalledOnce();
    expect(reportServerFailure).not.toHaveBeenCalled();
  });

  it("reports nothing for a rejected captcha", async () => {
    auth.signInWithPassword.mockResolvedValue(refusal("captcha_failed", 400));

    await signInAction(CREDENTIALS);

    expect(reportServerFailure).not.toHaveBeenCalled();
  });

  it("reports a Google start with no Supabase configuration once", async () => {
    vi.mocked(createSupabaseServerClient).mockRejectedValue(new SupabaseConfigError(["NEXT_PUBLIC_SUPABASE_URL"]));

    await startGoogleSignInAction({ from: "sign-in" });

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[auth] google sign-in start failed: unavailable");
  });
});

// implements FR-19 of pre-deploy-security-hardening: an outage met by an auth form (added by defect fix)
describe("auth forms during a Supabase outage", () => {
  const outage = () => ({ data: {}, error: new AuthRetryableFetchError("down", 503) });
  const lineFor = (operation: string) => `[auth] ${operation} unavailable: reason=AuthRetryableFetchError status=503`;
  const password = { password: NEW_PASSWORD, confirmPassword: NEW_PASSWORD } as never;

  it.each([
    ["sign-in", "signInWithPassword", () => signInAction(CREDENTIALS)],
    ["sign-up", "signUp", () => signUpAction(CREDENTIALS)],
    ["sign-out", "signOut", () => signOutAction()],
    ["recovery-request", "resetPasswordForEmail", () => requestRecoveryAction(RECOVERY_INPUT)],
    ["update-password", "updateUser", () => updatePasswordAction(password)],
  ] as const)("reports the %s outage once", async (operation, method, submit) => {
    auth[method].mockResolvedValue(outage());

    await submit();

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith(lineFor(operation));
  });

  it("reports nothing for wrong credentials", async () => {
    auth.signInWithPassword.mockResolvedValue(refusal("invalid_credentials", 400));

    await signInAction(CREDENTIALS);

    expect(reportServerFailure).not.toHaveBeenCalled();
  });
});
