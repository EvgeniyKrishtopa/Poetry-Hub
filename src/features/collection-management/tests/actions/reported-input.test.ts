// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";

import { saveCollectionPoemsAction } from "../../actions/save-collection-poems.actions";
import { checkSession } from "../../actions/session-check";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
vi.mock("../../actions/session-check", () => ({ checkSession: vi.fn() }));

const LINE = "[collection-management] save collection poems input rejected";
const INPUT = { collectionId: "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a", added: ["not-an-id"], removed: [] };

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: input the form could not have produced
describe("saveCollectionPoemsAction with a rejected change", () => {
  it("reports it once for a signed-in caller", async () => {
    vi.mocked(checkSession).mockResolvedValue({ ok: true });

    await saveCollectionPoemsAction(INPUT);

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith(LINE);
  });

  it("only logs it for a signed-out caller: anyone can post such input", async () => {
    vi.mocked(checkSession).mockResolvedValue({ ok: false, failure: "unauthenticated" });
    const logged = vi.spyOn(console, "error").mockImplementation(() => {});

    const result = await saveCollectionPoemsAction(INPUT);

    expect(result.data).toEqual({ status: "failed", failure: "unknown" });
    expect(reportServerFailure).not.toHaveBeenCalled();
    expect(logged).toHaveBeenCalledExactlyOnceWith(LINE);
  });

  it("reports nothing for input the action's schema refuses", async () => {
    const result = await saveCollectionPoemsAction({ ...INPUT, added: 1 } as never);

    expect(result.validationErrors).toBeDefined();
    expect(reportServerFailure).not.toHaveBeenCalled();
  });
});
