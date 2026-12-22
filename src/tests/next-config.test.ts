// implements FR-15 of pre-deploy-security-hardening
import { describe, expect, it } from "vitest";

import { IMAGE_MAX_BYTES } from "@/shared/lib/image-file/image-file.constants";

import nextConfig from "../../next.config";

/** The Server Action body limit as next.config.ts spells it. */
const BODY_SIZE_LIMIT = "4.5mb";

/** The same limit in bytes: Next reads `mb` as 1024 × 1024 bytes (deploy-preparation design D2). */
const BODY_SIZE_LIMIT_BYTES = 4.5 * 1024 * 1024;

/** The host's 4.5 MB request limit in its decimal reading, the smaller of the two. */
const HOST_REQUEST_LIMIT_BYTES = 4_500_000;

/** Room for the form's other fields (a poem text is at most 40 KB) and the multipart framing. */
const FORM_BUDGET_BYTES = 64 * 1024;

describe("next.config", () => {
  it("does not name the framework in responses", () => {
    expect(nextConfig.poweredByHeader).toBe(false);
  });

  // Left unset, Next warns at server start.
  it("prefetches one shared shell per route", () => {
    expect(nextConfig.partialPrefetching).toBe(true);
  });

  // implements NFR-1 of deploy-preparation
  it("limits a Server Action's body to the host's 4.5 MB", () => {
    expect(nextConfig.experimental?.serverActions?.bodySizeLimit).toBe(BODY_SIZE_LIMIT);
  });

  // implements NFR-1 of deploy-preparation
  it("keeps the largest allowed file and the rest of its form within both request limits", () => {
    const largestRequest = IMAGE_MAX_BYTES + FORM_BUDGET_BYTES;

    expect(largestRequest).toBeLessThanOrEqual(HOST_REQUEST_LIMIT_BYTES);
    expect(largestRequest).toBeLessThanOrEqual(BODY_SIZE_LIMIT_BYTES);
  });
});
