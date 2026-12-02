// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { z } from "zod";

import { reportServerFailure } from "@/shared/lib/error-reporting";

import { logFailure } from "../../dal/failure-log";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn() }));

beforeEach(() => {
  vi.spyOn(console, "error").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: database failures
describe("an auth database failure reaches the error tracker", () => {
  it.each([
    ["unavailable", { code: "XX000", status: 503 }],
    ["unknown", { code: "23514", status: 400 }],
    ["unknown", new z.ZodError([])],
  ])("sends a failure classified %s once, with the kind in the line", (kind, error) => {
    logFailure("check restriction", error);

    expect(reportServerFailure).toHaveBeenCalledOnce();
    expect(vi.mocked(reportServerFailure).mock.calls[0][0]).toContain(`(${kind})`);
    // The reporter writes the line itself.
    expect(console.error).not.toHaveBeenCalled();
  });

  it.each([
    ["restricted", { code: "AM001", status: 400 }],
    ["unauthenticated", { code: "PGRST301", status: 401 }],
  ])("keeps a %s answer in the log only", (kind, error) => {
    logFailure("check restriction", error);

    expect(reportServerFailure).not.toHaveBeenCalled();
    expect(console.error).toHaveBeenCalledOnce();
    expect(vi.mocked(console.error).mock.calls[0][0]).toContain(`(${kind})`);
  });
});
