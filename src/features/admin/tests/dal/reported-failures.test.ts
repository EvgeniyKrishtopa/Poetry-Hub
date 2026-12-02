// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { reportServerFailure } from "@/shared/lib/error-reporting";

import { logFailure, toAdminFailure } from "../../dal/rpc-failure";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn() }));

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: database failures
describe("an admin failure reaches the error tracker", () => {
  it.each([
    ["unavailable", { code: "XX000", status: 503 }],
    ["unknown", { code: "23514", status: 400 }],
    ["unknown", new z.ZodError([])],
  ])("sends a failure classified %s once, with the kind in the line", (kind, error) => {
    logFailure("block user", error);

    expect(reportServerFailure).toHaveBeenCalledOnce();
    expect(vi.mocked(reportServerFailure).mock.calls[0][0]).toContain(`(${kind})`);
    // The reporter writes the line itself.
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each([
    ["restricted", { code: "AM001", status: 400 }],
    ["unauthenticated", { code: "PGRST301", status: 401 }],
  ])("keeps a %s answer in the log only", (kind, error) => {
    logFailure("block user", error);

    expect(reportServerFailure).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledOnce();
    expect(vi.mocked(console.error).mock.calls[0][0]).toContain(`(${kind})`);
  });
});

describe("a refused admin check", () => {
  it("keeps its plain line and its security line, and sends nothing", () => {
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {});

    toAdminFailure("block user", { code: "42501", status: 403 });

    expect(reportServerFailure).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledExactlyOnceWith("[admin] block user failed: PostgrestError 42501 (forbidden)");
    expect(warned).toHaveBeenCalledOnce();
  });
});
