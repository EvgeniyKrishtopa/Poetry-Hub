// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { ContentfulError, contentfulQuery } from "@/shared/lib/contentful";
import { reportServerFailure } from "@/shared/lib/error-reporting";

import { getHomeBanner } from "../../dal/home-banner";
import { getGreetingByKey } from "../../dal/home-greeting";
import { ABOUT_GREETING_KEY } from "../../model/home.constants";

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
describe.each([
  ["home banner", () => getHomeBanner(), { homeBannerCollection: { items: [] } }],
  ["home greeting", () => getGreetingByKey(ABOUT_GREETING_KEY), { greetingCollection: { items: [] } }],
])("%s", (_name, read, empty) => {
  it("reports a refused token once", async () => {
    vi.mocked(contentfulQuery).mockRejectedValue(REFUSED);

    await read();

    expect(reportServerFailure).toHaveBeenCalledOnce();
    expect(vi.mocked(reportServerFailure).mock.calls[0][0]).toContain("reason=auth status=401");
  });

  it("keeps a missing entry, which built-in copy replaces, in the log only", async () => {
    vi.mocked(contentfulQuery).mockResolvedValue(empty);

    await read();

    expect(reportServerFailure).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledOnce();
  });
});
