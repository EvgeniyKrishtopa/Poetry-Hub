// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";

import { saveCollectionPoemsAction } from "../../actions/save-collection-poems.actions";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));

const COLLECTION_ID = "5d4c3b2a-1f0e-4d9c-8b7a-6f5e4d3c2b1a";

// implements FR-19 of pre-deploy-security-hardening: input the form could not have produced
describe("saveCollectionPoemsAction", () => {
  it("reports a rejected change once", async () => {
    await saveCollectionPoemsAction({ collectionId: COLLECTION_ID, added: ["not-an-id"], removed: [] });

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith(
      "[collection-management] save collection poems input rejected",
    );
  });
});
