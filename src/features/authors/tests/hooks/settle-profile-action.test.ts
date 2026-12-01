// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";

import { settleProfileAction } from "../../hooks/settle-profile-action";

vi.mock("@/shared/lib/error-reporting/report-rejected-call", () => ({ reportRejectedCall: vi.fn() }));

const LOST = new TypeError("Failed to fetch");

afterEach(() => vi.clearAllMocks());

describe("settleProfileAction", () => {
  // implements FR-19 of pre-deploy-security-hardening: a rejected profile call is reported once
  it("reports a rejected call once", async () => {
    await settleProfileAction(() => Promise.reject(LOST));

    expect(reportRejectedCall).toHaveBeenCalledExactlyOnceWith("[authors] action call rejected: TypeError", LOST);
  });
});
