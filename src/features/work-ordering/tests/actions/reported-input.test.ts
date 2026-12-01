// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";

import { runMove } from "../../actions/run-move";
import { checkSession } from "../../actions/session-check";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
vi.mock("../../actions/session-check", () => ({ checkSession: vi.fn() }));

const LINE = "[work-ordering] move input rejected";

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: input the board could not have produced
describe("runMove with rejected ids", () => {
  it("reports it once for a signed-in caller, and writes nothing", async () => {
    vi.mocked(checkSession).mockResolvedValue({ ok: true });
    const write = vi.fn();

    await expect(runMove(false, write)).resolves.toEqual({ ok: false, reason: "failed" });

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith(LINE);
    expect(write).not.toHaveBeenCalled();
  });

  it.each(["unauthenticated", "unavailable"] as const)(
    "only logs it when the session is %s: anyone can post such input",
    async (failure) => {
      vi.mocked(checkSession).mockResolvedValue({ ok: false, failure });
      const logged = vi.spyOn(console, "error").mockImplementation(() => {});

      await expect(runMove(false, vi.fn())).resolves.toEqual({ ok: false, reason: "failed" });

      expect(reportServerFailure).not.toHaveBeenCalled();
      expect(logged).toHaveBeenCalledExactlyOnceWith(LINE);
    },
  );
});
