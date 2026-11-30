// @vitest-environment node
import { init } from "@sentry/nextjs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { register } from "../instrumentation";

vi.mock("@sentry/nextjs", () => ({
  init: vi.fn(),
  captureRequestError: vi.fn(),
  httpIntegration: vi.fn(() => ({ name: "Http" })),
}));

const DSN = "https://public@o0.ingest.example/1";
const DEFAULT_INTEGRATIONS = [{ name: "ProcessSession" }, { name: "Http" }, { name: "OnUncaughtException" }];

type Integration = { readonly name: string };

/** The `integrations` filter the init call was given, applied to the SDK's defaults. */
function keptNames(started: ReturnType<typeof vi.mocked<typeof init>>): string[] {
  const integrations = started.mock.calls[0]?.[0]?.integrations as (defaults: Integration[]) => Integration[];
  return integrations(DEFAULT_INTEGRATIONS).map((integration) => integration.name);
}

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
  vi.resetModules();
});

// implements FR-12 of pre-deploy-security-hardening: not configured, and errors only
describe("the server's tracker", () => {
  it("does not start without a DSN", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "");

    await register();

    expect(init).not.toHaveBeenCalled();
  });

  it("does not start outside the Node runtime", async () => {
    vi.stubEnv("NEXT_RUNTIME", "edge");
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", DSN);

    await register();

    expect(init).not.toHaveBeenCalled();
  });

  it("starts without the integrations that send sessions", async () => {
    vi.stubEnv("NEXT_RUNTIME", "nodejs");
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", DSN);

    await register();

    // `resetModules` gives each test its own copy of the SDK mock, so take the one `register` used.
    const sentry = await import("@sentry/nextjs");
    expect(sentry.init).toHaveBeenCalledOnce();
    expect(keptNames(vi.mocked(sentry.init))).toEqual(["OnUncaughtException", "Http"]);
  });
});

describe("the browser's tracker", () => {
  async function loadClient() {
    await import("../instrumentation-client");
    const sentry = await import("@sentry/nextjs");
    return vi.mocked(sentry.init);
  }

  it("does not start without a DSN", async () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "");

    const started = await loadClient();

    expect(started).not.toHaveBeenCalled();
  });

  it("starts without the session integration", async () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", DSN);

    const started = await loadClient();

    const filter = started.mock.calls[0]?.[0]?.integrations as (defaults: Integration[]) => Integration[];
    expect(filter([{ name: "BrowserSession" }, { name: "GlobalHandlers" }])).toEqual([{ name: "GlobalHandlers" }]);
  });
});
