// @vitest-environment node
import { updateTag } from "next/cache";
import { describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";

import { expireAuthorWorksTag } from "../../actions/expire-author-works-tag";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
vi.mock("next/cache", () => ({ updateTag: vi.fn() }));

// implements FR-19 of pre-deploy-security-hardening: a best-effort step
describe("expireAuthorWorksTag", () => {
  it("reports a throw once, without failing the call", () => {
    vi.mocked(updateTag).mockImplementationOnce(() => {
      throw new TypeError("no store");
    });

    expect(() => expireAuthorWorksTag("author-1")).not.toThrow();
    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[collection-management] expire author works tag failed: TypeError");
  });
});
