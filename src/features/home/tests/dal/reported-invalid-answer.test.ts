// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";
import { createSupabasePublicClient } from "@/shared/lib/supabase/public";

import { getHomeFeaturedIds } from "../../dal/home-featured";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn() }));
vi.mock("@/shared/lib/supabase/public", () => ({ createSupabasePublicClient: vi.fn() }));

// implements FR-19 of pre-deploy-security-hardening: an answer that fails its schema
describe("the featured ids read", () => {
  it("sends an invalid answer once", async () => {
    const rpc = vi.fn(async () => ({ data: { poem_ids: "x" }, error: null, status: 200 }));
    vi.mocked(createSupabasePublicClient).mockReturnValue({ rpc } as unknown as ReturnType<typeof createSupabasePublicClient>);

    await getHomeFeaturedIds();

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[home] read featured ids failed: invalid answer");
  });
});
