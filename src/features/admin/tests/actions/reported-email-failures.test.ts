// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { sendEmail } from "@/shared/lib/email";
import { reportServerFailure } from "@/shared/lib/error-reporting";

import { sendActionNotice } from "../../actions/send-action-notice";
import { sendWarningAction } from "../../actions/send-warning.actions";
import { checkSession } from "../../actions/session-check";
import { markWarned, startWarning } from "../../dal/violation-rpc";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
// Only the send is replaced: the delivery flag is read from the environment.
vi.mock("@/shared/lib/email", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/lib/email")>()),
  sendEmail: vi.fn(),
}));
vi.mock("../../actions/session-check", () => ({ checkSession: vi.fn() }));
vi.mock("../../dal/violation-rpc", () => ({ startWarning: vi.fn(), markWarned: vi.fn(), logNotice: vi.fn() }));

const CASE_ID = "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a";
const REFUSED = { ok: false, reason: "http", status: 401 } as const;

const NOTICE = {
  kind: "block",
  userId: CASE_ID,
  email: "reader@example.com",
} as unknown as Parameters<typeof sendActionNotice>[0];

beforeEach(() => {
  vi.mocked(checkSession).mockResolvedValue({ ok: true } as Awaited<ReturnType<typeof checkSession>>);
  vi.mocked(startWarning).mockResolvedValue({ ok: true, status: "ready", email: "reader@example.com" });
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: admin emails
describe("an admin notice", () => {
  it("reports a send the service refused once", async () => {
    vi.mocked(sendEmail).mockResolvedValue(REFUSED);

    await sendActionNotice(NOTICE);

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[admin] action notice not sent: block: http 401");
  });

  it("keeps an account with no address in the log only", async () => {
    await sendActionNotice({ ...NOTICE, email: null });

    expect(reportServerFailure).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledExactlyOnceWith("[admin] action notice not sent: block: no-address");
  });
});

describe("an admin warning", () => {
  const INPUT = { caseId: CASE_ID, message: "Please remove the copied text." };

  it("reports an email that was not sent once", async () => {
    vi.mocked(sendEmail).mockResolvedValue(REFUSED);

    await sendWarningAction(INPUT);

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith(
      `[admin] warning email not sent (http 401): case ${CASE_ID}`,
    );
  });

  it("does not report an unrecorded case again: markWarned has decided", async () => {
    vi.mocked(sendEmail).mockResolvedValue({ ok: true });
    vi.mocked(markWarned).mockResolvedValue({ ok: false, failure: "unavailable" });

    await sendWarningAction(INPUT);

    expect(reportServerFailure).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledExactlyOnceWith(
      `[admin] warning email accepted, case not recorded: case ${CASE_ID}`,
    );
  });
});
