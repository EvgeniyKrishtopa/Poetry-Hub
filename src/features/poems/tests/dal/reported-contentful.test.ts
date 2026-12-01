// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ContentfulError, contentfulQuery } from "@/shared/lib/contentful";
import { reportServerFailure } from "@/shared/lib/error-reporting";

import { listPoemGenres } from "../../dal/poem-genres";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
vi.mock("@/shared/lib/contentful", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/lib/contentful")>()),
  contentfulQuery: vi.fn(),
  getContentfulSpaceId: vi.fn(() => "space"),
}));

const REFUSED = new ContentfulError("auth", "refused", { status: 401 });

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: Contentful failures
describe("poem genres", () => {
  it("reports a refused token once", async () => {
    vi.mocked(contentfulQuery).mockRejectedValue(REFUSED);

    await listPoemGenres();

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[poems] list genres failed: auth");
  });

  it("reports a dropped entry once", async () => {
    vi.mocked(contentfulQuery).mockResolvedValue({ tagCollection: { total: 1, items: [{ sys: { id: "broken" } }] } });

    await listPoemGenres();

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[poems] genre entry dropped: reason=invalid id=broken");
  });
});
