// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";
import { createSupabasePublicClient } from "@/shared/lib/supabase/public";

import { listAuthorPoems } from "../../dal/author-poems";
import { listLatestPoems } from "../../dal/latest-poems";
import { listPublicPoemRefs } from "../../dal/public-poem-refs";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn() }));
vi.mock("@/shared/lib/supabase/public", () => ({ createSupabasePublicClient: vi.fn() }));

const AUTHOR_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";

/** The read fails with this error before any query: the catch classifies it like a query's own error. */
function failWith(error: object): void {
  vi.mocked(createSupabasePublicClient).mockImplementation(() => {
    throw error;
  });
}

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: public reads
describe.each([
  ["the author poems read", () => listAuthorPoems(AUTHOR_ID)],
  ["the latest poems read", () => listLatestPoems(4)],
  ["the poem refs read", () => listPublicPoemRefs()],
])("%s reaches the error tracker", (_name, read) => {
  it.each([
    ["an outage", { code: "XX000", status: 503 }],
    ["an unknown answer", { code: "23514", status: 400 }],
    ["a refused key", { code: "PGRST301", status: 401 }],
  ])("sends %s once", async (_case, error) => {
    failWith(error);

    await read();

    expect(reportServerFailure).toHaveBeenCalledOnce();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("keeps a restricted answer in the log only", async () => {
    failWith({ code: "AM001", status: 400 });

    await read();

    expect(reportServerFailure).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledOnce();
  });
});
