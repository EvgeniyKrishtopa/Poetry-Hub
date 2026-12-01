// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";

import { getSiteUrl } from "../site-url";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));

afterEach(() => {
  vi.unstubAllEnvs();
});

// implements FR-19 of pre-deploy-security-hardening: a site address that is not an absolute URL
describe("getSiteUrl", () => {
  it("reports an invalid setting once per process, naming the variable only", () => {
    vi.stubEnv("SITE_URL", "not-a-url");

    getSiteUrl();
    getSiteUrl();

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith(
      "[seo] SITE_URL is not an absolute http(s) URL, using the next fallback",
    );
  });
});
