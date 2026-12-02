// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { logSecurityEvent } from "..";

describe("logSecurityEvent", () => {
  beforeEach(() => {
    vi.spyOn(console, "warn").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // implements FR-13, NFR-2 of pre-deploy-security-hardening: the kind, the event and the source, nothing else
  it("writes one JSON line with exactly the kind, the event and the source", () => {
    logSecurityEvent("sign-in-failed", "auth");

    expect(console.warn).toHaveBeenCalledExactlyOnceWith(
      '{"kind":"security","event":"sign-in-failed","source":"auth"}',
    );
  });
});
