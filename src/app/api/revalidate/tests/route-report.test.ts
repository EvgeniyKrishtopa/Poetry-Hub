// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";

import { POST } from "../route";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
vi.mock("@/shared/lib/contentful", () => ({
  CONTENTFUL_CACHE_TAG: "contentful",
  verifyWebhookSecret: vi.fn(() => "not-configured"),
}));

// implements FR-19 of pre-deploy-security-hardening: a missing revalidation secret
describe("POST /api/revalidate", () => {
  it("reports a missing secret once", async () => {
    await POST(new Request("http://localhost/api/revalidate", { method: "POST" }));

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[contentful] revalidation secret is not configured");
  });
});
