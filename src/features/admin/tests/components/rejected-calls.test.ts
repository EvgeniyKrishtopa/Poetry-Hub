// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";

import { deleteCollectionAction } from "../../actions/delete-collection.actions";
import { blockUserAction } from "../../actions/block-user.actions";
import { startTotpEnrolmentAction } from "../../actions/start-totp-enrolment.actions";
import { verifyTotpCodeAction } from "../../actions/verify-totp-code.actions";
import { callDelete } from "../../components/AdminDeleteButton/call-delete";
import { callModeration } from "../../components/AdminUserRow/call-moderation";
import { submitTotpCode } from "../../components/TotpCodeForm/submit-totp-code";
import { startEnrolment } from "../../components/TotpEnrolment/start-enrolment";
import { callCaseAction } from "../../hooks/call-case-action";

vi.mock("@/shared/lib/error-reporting/report-rejected-call", () => ({ reportRejectedCall: vi.fn() }));
vi.mock("../../actions/delete-collection.actions", () => ({ deleteCollectionAction: vi.fn() }));
vi.mock("../../actions/delete-poem.actions", () => ({ deletePoemAction: vi.fn() }));
vi.mock("../../actions/ban-user.actions", () => ({ banUserAction: vi.fn() }));
vi.mock("../../actions/block-user.actions", () => ({ blockUserAction: vi.fn() }));
vi.mock("../../actions/revoke-sessions.actions", () => ({ revokeSessionsAction: vi.fn() }));
vi.mock("../../actions/unblock-user.actions", () => ({ unblockUserAction: vi.fn() }));
vi.mock("../../actions/start-totp-enrolment.actions", () => ({ startTotpEnrolmentAction: vi.fn() }));
vi.mock("../../actions/verify-totp-code.actions", () => ({ verifyTotpCodeAction: vi.fn() }));

const ID = "5b1f0a52-3a39-4d0e-9f0c-2f0a3b6c9d11";
const LOST = new TypeError("Failed to fetch");
const TOTP_INPUT = { factorId: ID, code: "123456" };

afterEach(() => vi.clearAllMocks());

// implements FR-19 of pre-deploy-security-hardening: each rejected admin call is reported once
describe("rejected admin action calls", () => {
  it.each<[string, () => Promise<unknown>, string]>([
    [
      "delete",
      () => {
        vi.mocked(deleteCollectionAction).mockRejectedValue(LOST);
        return callDelete("collection", ID);
      },
      "[admin] delete call rejected: TypeError",
    ],
    [
      "moderation",
      () => {
        vi.mocked(blockUserAction).mockRejectedValue(LOST);
        return callModeration("block", ID);
      },
      "[admin] moderation call rejected: TypeError",
    ],
    [
      "second factor code",
      () => {
        vi.mocked(verifyTotpCodeAction).mockRejectedValue(LOST);
        return submitTotpCode(TOTP_INPUT);
      },
      "[admin] totp code call rejected: TypeError",
    ],
    [
      "second factor enrolment",
      () => {
        vi.mocked(startTotpEnrolmentAction).mockRejectedValue(LOST);
        return startEnrolment();
      },
      "[admin] totp enrolment call rejected: TypeError",
    ],
    [
      "violation case",
      () => callCaseAction(() => Promise.reject(LOST)),
      "[admin] case action failed: TypeError",
    ],
  ])("reports a rejected %s call once", async (_case, call, line) => {
    await call();

    expect(reportRejectedCall).toHaveBeenCalledExactlyOnceWith(line, LOST);
  });

  // What these two rethrow reaches the error screen, which reports it (FR-12).
  it("reports nothing for an error the second factor wrappers rethrow", async () => {
    const redirect = new Error("NEXT_REDIRECT");
    vi.mocked(verifyTotpCodeAction).mockRejectedValue(redirect);
    vi.mocked(startTotpEnrolmentAction).mockRejectedValue(redirect);

    await expect(submitTotpCode(TOTP_INPUT)).rejects.toBe(redirect);
    await expect(startEnrolment()).rejects.toBe(redirect);

    expect(reportRejectedCall).not.toHaveBeenCalled();
  });
});
