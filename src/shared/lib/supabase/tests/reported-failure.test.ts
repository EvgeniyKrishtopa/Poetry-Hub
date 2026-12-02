import { describe, expect, it } from "vitest";

import { isReportedSupabaseFailure, type SupabaseFailure } from "../classify-error";

// implements FR-19 of pre-deploy-security-hardening: which Supabase failure kinds are sent
describe("isReportedSupabaseFailure", () => {
  it.each<[SupabaseFailure, boolean, boolean]>([
    ["unknown", true, true],
    ["unavailable", true, true],
    ["restricted", false, false],
    ["unauthenticated", false, true],
  ])("%s: session client %s, public client %s", (failure, onSession, onPublic) => {
    expect(isReportedSupabaseFailure(failure, "session")).toBe(onSession);
    expect(isReportedSupabaseFailure(failure, "public")).toBe(onPublic);
  });
});
