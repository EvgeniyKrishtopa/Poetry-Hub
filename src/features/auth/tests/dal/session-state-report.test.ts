// @vitest-environment node
import { AuthRetryableFetchError, type SupabaseClient } from "@supabase/supabase-js";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";

import { getSessionState } from "../../dal/current-user";

vi.mock("next/server", () => ({ connection: vi.fn() }));
vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn() }));
vi.mock("@/shared/lib/supabase/server", () => ({ createSupabaseServerClient: vi.fn() }));

// React's `cache` remembers results only inside a server request, so the test checks that the check is wrapped.
const wrapped = vi.hoisted(() => [] as unknown[]);
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  cache: <T>(fn: T): T => {
    wrapped.push(fn);
    return fn;
  },
}));

const getClaims = vi.fn();

beforeEach(() => {
  vi.mocked(createSupabaseServerClient).mockResolvedValue({ auth: { getClaims } } as unknown as SupabaseClient);
});

afterEach(() => {
  vi.clearAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: the session check once per request
describe("getSessionState", () => {
  it("is wrapped in cache(), so one render checks once", () => {
    expect(wrapped).toEqual([getSessionState]);
  });

  it("reports a returned outage once, with its name and status", async () => {
    getClaims.mockResolvedValue({ data: null, error: new AuthRetryableFetchError("fetch failed", 503) });

    await getSessionState();

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith(
      "[auth] session check unavailable: AuthRetryableFetchError 503",
    );
  });

  it("reports a thrown outage once", async () => {
    getClaims.mockRejectedValue(new TypeError("fetch failed"));

    await getSessionState();

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[auth] session check failed: TypeError");
  });

  it.each([
    ["signed in", { data: { claims: { sub: "user-1" } }, error: null }],
    ["signed out", { data: null, error: null }],
  ])("reports nothing for a %s session", async (_case, result) => {
    getClaims.mockResolvedValue(result);

    await getSessionState();

    expect(reportServerFailure).not.toHaveBeenCalled();
  });
});
