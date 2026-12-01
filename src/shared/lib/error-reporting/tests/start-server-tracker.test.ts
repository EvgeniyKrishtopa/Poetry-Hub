// @vitest-environment node
import { init } from "@sentry/nextjs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { startServerTracker } from "../start-server-tracker";

vi.mock("@sentry/nextjs", () => ({
  init: vi.fn(),
  httpIntegration: vi.fn(() => ({ name: "Http" })),
}));

const DSN = "https://public@o0.ingest.example/1";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("startServerTracker", () => {
  // implements FR-12, FR-19 of pre-deploy-security-hardening: errors only, and a repeated failure is sent again
  it("drops the process session and the repeat filter, and replaces the HTTP integration", () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", DSN);

    startServerTracker();

    const choose = vi.mocked(init).mock.calls[0][0]?.integrations;
    if (typeof choose !== "function") throw new Error("expected the integrations to be chosen from the defaults");
    const defaults = ["ProcessSession", "Dedupe", "Http", "LinkedErrors"].map((name) => ({ name }));
    expect(choose(defaults).map((integration) => integration.name)).toEqual(["LinkedErrors", "Http"]);
  });
});
