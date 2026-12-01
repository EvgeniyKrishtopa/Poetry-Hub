import { describe, expect, it } from "vitest";

import { describeAuthOutage } from "../../model/auth-outage";
import { getSupabaseRateLimitLine } from "../../model/supabase-rate-limit-line";

// implements FR-19 of pre-deploy-security-hardening: what a reported auth line holds
describe("describeAuthOutage", () => {
  it("names only the reason when the error has no status", () => {
    expect(describeAuthOutage(new TypeError("fetch failed"))).toBe("reason=TypeError");
  });
});

describe("getSupabaseRateLimitLine", () => {
  it("leaves out a missing status and a code of any other shape", () => {
    const line = getSupabaseRateLimitLine("sign-in", { code: "slow down, reader@example.com" });

    expect(line).toBe("[auth] rate limited by supabase: operation=sign-in");
  });
});
