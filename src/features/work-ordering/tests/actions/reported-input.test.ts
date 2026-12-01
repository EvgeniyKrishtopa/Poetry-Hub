// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";

import { runMove } from "../../actions/run-move";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));

// implements FR-19 of pre-deploy-security-hardening: input the board could not have produced
describe("runMove", () => {
  it("reports rejected ids once, and writes nothing", async () => {
    const write = vi.fn();

    await runMove(false, write);

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[work-ordering] move input rejected");
    expect(write).not.toHaveBeenCalled();
  });
});
