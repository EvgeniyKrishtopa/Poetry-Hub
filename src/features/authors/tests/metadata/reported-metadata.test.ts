// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";

import { getPublicAuthor } from "../../dal/public-authors";
import { getAuthorPageMetadata } from "../../metadata/author-page-metadata";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
vi.mock("../../dal/public-authors", () => ({ getPublicAuthor: vi.fn() }));

// implements FR-19 of pre-deploy-security-hardening: page metadata that could not be built
describe("getAuthorPageMetadata", () => {
  it("reports it once, with the error's name only", async () => {
    const broken = {
      get id(): string {
        throw new TypeError("broken");
      },
    };
    vi.mocked(getPublicAuthor).mockResolvedValue({ ok: true, author: broken as never });

    await getAuthorPageMetadata("author-1");

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[authors] build author page metadata failed: TypeError");
  });
});
