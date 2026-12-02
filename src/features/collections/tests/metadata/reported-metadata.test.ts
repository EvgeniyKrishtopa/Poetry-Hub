// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { getPublicAuthorName } from "@/features/authors";
import { reportServerFailure } from "@/shared/lib/error-reporting";

import { getPublicCollection } from "../../dal/public-collections";
import { getPublicCollectionPageMetadata } from "../../metadata/collection-page-metadata";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
vi.mock("@/features/authors", () => ({ getPublicAuthorName: vi.fn() }));
vi.mock("../../dal/public-collections", () => ({ getPublicCollection: vi.fn() }));

// implements FR-19 of pre-deploy-security-hardening: page metadata that could not be built
describe("getPublicCollectionPageMetadata", () => {
  it("reports it once, with the error's name only", async () => {
    const broken = {
      get title(): string {
        throw new TypeError("broken");
      },
    };
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: true, name: "Author" } as never);
    vi.mocked(getPublicCollection).mockResolvedValue({ ok: true, collection: broken as never });

    await getPublicCollectionPageMetadata("author-1", "collection-1");

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith(
      "[collections] build collection page metadata failed: TypeError",
    );
  });
});
