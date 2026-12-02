// @vitest-environment node
import { describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";

import { reencodeImage } from "../reencode-image";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));

// implements FR-19 of pre-deploy-security-hardening: an image the server could not re-encode
describe("reencodeImage", () => {
  it("reports it once", async () => {
    const file = new File(["not an image"], "photo.png");

    await reencodeImage(file, "png");

    expect(reportServerFailure).toHaveBeenCalledOnce();
  });
});
