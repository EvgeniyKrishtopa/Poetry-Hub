// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { getPublicAuthorName } from "@/features/authors";
import { reportServerFailure } from "@/shared/lib/error-reporting";

import { getAuthorPoem } from "../../dal/author-poems";
import { getPoemPageMetadata } from "../../metadata/poem-page-metadata";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
vi.mock("@/features/authors", () => ({ getPublicAuthorName: vi.fn() }));
vi.mock("../../dal/author-poems", () => ({ getAuthorPoem: vi.fn() }));

// implements FR-19 of pre-deploy-security-hardening: page metadata that could not be built
describe("getPoemPageMetadata", () => {
  it("reports it once, with the error's name only", async () => {
    const broken = {
      get title(): string {
        throw new TypeError("broken");
      },
    };
    vi.mocked(getPublicAuthorName).mockResolvedValue({ ok: true, name: "Author" } as never);
    vi.mocked(getAuthorPoem).mockResolvedValue({ ok: true, poem: broken as never });

    await getPoemPageMetadata("author-1", "poem-1");

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[poems] build poem page metadata failed: TypeError");
  });
});
