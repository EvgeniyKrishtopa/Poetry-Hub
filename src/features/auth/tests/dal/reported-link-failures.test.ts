// @vitest-environment node
import { AuthApiError, AuthRetryableFetchError, type SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";
import { SupabaseConfigError } from "@/shared/lib/supabase";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";

import { confirmRecovery } from "../../dal/confirm-recovery";
import { confirmSignUp } from "../../dal/confirm-sign-up";
import { finishGoogleSignIn } from "../../dal/finish-google-sign-in";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
vi.mock("@/shared/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

const TOKEN_HASH = "token-hash-1";
const auth = { verifyOtp: vi.fn(), exchangeCodeForSession: vi.fn() };

beforeEach(() => {
  vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth } as unknown as SupabaseClient);
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: link outages are sent, refused links are not
describe.each([
  ["email confirmation", () => confirmSignUp(TOKEN_HASH, "email"), "[auth] email confirmation unavailable"],
  ["recovery link", () => confirmRecovery(TOKEN_HASH, "recovery"), "[auth] recovery link verification unavailable"],
])("%s", (_name, confirm, prefix) => {
  it.each([
    ["a 503", new AuthRetryableFetchError("down", 503), "reason=AuthRetryableFetchError status=503"],
    ["a 429", new AuthApiError("slow down", 429, "over_request_rate_limit"), "reason=AuthApiError status=429"],
    ["a network failure", new AuthRetryableFetchError("down", 0), "reason=AuthRetryableFetchError"],
  ])("reports %s once", async (_case, error, detail) => {
    auth.verifyOtp.mockResolvedValue({ error });

    await expect(confirm()).resolves.toBe("failed");

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith(`${prefix}: ${detail}`);
  });

  it("reports nothing for a refused link", async () => {
    auth.verifyOtp.mockResolvedValue({ error: new AuthApiError("expired", 403, "otp_expired") });

    await expect(confirm()).resolves.toBe("failed");

    expect(reportServerFailure).not.toHaveBeenCalled();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("reports a thrown outage once", async () => {
    auth.verifyOtp.mockRejectedValue(new TypeError("fetch failed"));

    await confirm();

    expect(reportServerFailure).toHaveBeenCalledOnce();
  });
});

describe("Google sign-in callback", () => {
  const params = { code: "code-1", error: null, errorCode: null, errorDescription: null };

  it("reports an exchange that met an outage once", async () => {
    auth.exchangeCodeForSession.mockResolvedValue({ data: {}, error: new AuthRetryableFetchError("down", 503) });

    await finishGoogleSignIn(params);

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[auth] google sign-in failed: AuthRetryableFetchError");
  });

  it("reports a thrown exchange once", async () => {
    auth.exchangeCodeForSession.mockRejectedValue(new TypeError("fetch failed"));

    await finishGoogleSignIn(params);

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[auth] google sign-in failed: TypeError");
  });

  it("reports a missing Supabase configuration once", async () => {
    vi.mocked(createSupabaseServerClient).mockRejectedValue(new SupabaseConfigError(["NEXT_PUBLIC_SUPABASE_URL"]));

    await finishGoogleSignIn(params);

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[auth] google sign-in failed: SupabaseConfigError");
  });

  it("only logs a code that Supabase refuses with a 4xx: anyone can open the address", async () => {
    const error = new AuthApiError("expired", 400, "flow_state_expired");
    auth.exchangeCodeForSession.mockResolvedValue({ data: {}, error });

    await finishGoogleSignIn(params);

    expect(reportServerFailure).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledExactlyOnceWith("[auth] google sign-in failed: flow_state_expired");
  });

  it.each([
    ["a missing code", { code: null, error: null, errorCode: null, errorDescription: null }],
    ["a forged error", { code: null, error: "x", errorCode: "forged", errorDescription: null }],
    ["a cancel", { code: null, error: "access_denied", errorCode: null, errorDescription: "" }],
    ["a blocked account", { code: null, error: "access_denied", errorCode: "user_banned", errorDescription: null }],
  ])("reports nothing for %s", async (_case, refused) => {
    const result = await finishGoogleSignIn(refused);

    expect(result.ok).toBe(false);
    expect(reportServerFailure).not.toHaveBeenCalled();
  });
});
