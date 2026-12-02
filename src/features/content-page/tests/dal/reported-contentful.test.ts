// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { contentfulQuery } from "@/shared/lib/contentful";
import { reportServerFailure } from "@/shared/lib/error-reporting";

import { getContentPage } from "../../dal/content-page";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
vi.mock("@/shared/lib/contentful", async (importOriginal) => ({
  ...(await importOriginal<typeof import("@/shared/lib/contentful")>()),
  contentfulQuery: vi.fn(),
  getContentfulSpaceId: vi.fn(() => "space"),
}));

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: Contentful failures
describe("content page", () => {
  it("reports a missing entry once: the page has no built-in copy", async () => {
    vi.mocked(contentfulQuery).mockResolvedValue({ greetingCollection: { items: [] } });

    await getContentPage("about_page");

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith(
      "[contentful] content page failed: key=about_page reason=not-found",
    );
  });
});
