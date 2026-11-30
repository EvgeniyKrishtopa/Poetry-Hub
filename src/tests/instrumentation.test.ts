// @vitest-environment node
import { captureRequestError, init } from "@sentry/nextjs";
import { afterEach, describe, expect, it, vi } from "vitest";

import { onRequestError, register } from "../instrumentation";

vi.mock("@sentry/nextjs", () => ({
  init: vi.fn(),
  captureRequestError: vi.fn(),
  httpIntegration: vi.fn(() => ({ name: "Http" })),
}));

const DSN = "https://public@o0.ingest.example/1";
const DEFAULT_INTEGRATIONS = [{ name: "ProcessSession" }, { name: "Http" }, { name: "OnUncaughtException" }];
/** What must reach `init`, or events leave unscrubbed. `beforeSend` is any function: each test loads its own copy. */
const SCRUBBING_OPTIONS = {
  dsn: DSN,
  beforeSend: expect.any(Function),
  maxBreadcrumbs: 0,
  sendClientReports: false,
  dataCollection: expect.objectContaining({ userInfo: false, cookies: false }),
};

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
  // First, before `resetModules` runs, so the mock compared with is the one `instrumentation.ts` imported.
  it("receives the errors Next's request hook sees", () => {
    expect(onRequestError).toBe(captureRequestError);
  });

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
    expect(sentry.init).toHaveBeenCalledExactlyOnceWith(expect.objectContaining(SCRUBBING_OPTIONS));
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

    expect(started).toHaveBeenCalledExactlyOnceWith(expect.objectContaining(SCRUBBING_OPTIONS));
    const filter = started.mock.calls[0]?.[0]?.integrations as (defaults: Integration[]) => Integration[];
    expect(filter([{ name: "BrowserSession" }, { name: "GlobalHandlers" }])).toEqual([{ name: "GlobalHandlers" }]);
  });
});
