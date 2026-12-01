import { redirect } from "next/navigation";
import { afterEach, describe, expect, it, vi } from "vitest";

import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";

import { requestRecoveryAction, startGoogleSignInAction, updatePasswordAction } from "../../actions/auth.actions";
import { submitGoogleSignIn } from "../../components/GoogleSignInButton/submit-google-sign-in";
import { submitNewPassword } from "../../components/ResetPasswordForm/submit-new-password";
import { submitRecoveryRequest } from "../../components/SignInForm/submit-recovery-request";

vi.mock("@/shared/lib/error-reporting/report-rejected-call", () => ({ reportRejectedCall: vi.fn() }));
vi.mock("../../actions/auth.actions", () => ({
  requestRecoveryAction: vi.fn(),
  startGoogleSignInAction: vi.fn(),
  updatePasswordAction: vi.fn(),
}));

const LOST = new TypeError("Failed to fetch");

function passwordForm(): FormData {
  const formData = new FormData();
  formData.set("password", "correct-horse-battery");
  return formData;
}

/** The error Next throws for `redirect()`, as a successful start rejects the action's promise with it. */
function captureRedirectError(): unknown {
  try {
    redirect("https://accounts.example.test/authorize");
  } catch (error) {
    return error;
  }
  throw new Error("redirect() did not throw");
}

afterEach(() => vi.clearAllMocks());

// implements FR-19 of pre-deploy-security-hardening: each rejected auth call is reported once
describe("rejected auth action calls", () => {
  it("reports a Google start that never reached the server", async () => {
    vi.mocked(startGoogleSignInAction).mockRejectedValue(LOST);

    await submitGoogleSignIn("sign-in");

    expect(reportRejectedCall).toHaveBeenCalledExactlyOnceWith("[auth] google sign-in call rejected: TypeError", LOST);
  });

  it("reports nothing for Next's redirect to Google", async () => {
    const redirectError = captureRedirectError();
    vi.mocked(startGoogleSignInAction).mockRejectedValue(redirectError);

    await expect(submitGoogleSignIn("sign-in")).rejects.toBe(redirectError);

    expect(reportRejectedCall).not.toHaveBeenCalled();
  });

  it("reports a recovery request over a dropped connection", async () => {
    vi.mocked(requestRecoveryAction).mockRejectedValue(LOST);

    await submitRecoveryRequest("reader@example.com", "token");

    expect(reportRejectedCall).toHaveBeenCalledExactlyOnceWith("[auth] recovery request call rejected: TypeError", LOST);
  });

  it("reports a new password over a dropped connection", async () => {
    vi.mocked(updatePasswordAction).mockRejectedValue(LOST);

    await submitNewPassword({ status: "idle" }, passwordForm());

    expect(reportRejectedCall).toHaveBeenCalledExactlyOnceWith("[auth] new password call rejected: TypeError", LOST);
  });

  // What these two rethrow reaches the error screen, which reports it (FR-12).
  it("reports nothing for an error the password calls rethrow", async () => {
    const error = new Error("something else");
    vi.mocked(requestRecoveryAction).mockRejectedValue(error);
    vi.mocked(updatePasswordAction).mockRejectedValue(error);

    await expect(submitRecoveryRequest("reader@example.com", "token")).rejects.toBe(error);
    await expect(submitNewPassword({ status: "idle" }, passwordForm())).rejects.toBe(error);

    expect(reportRejectedCall).not.toHaveBeenCalled();
  });
});
