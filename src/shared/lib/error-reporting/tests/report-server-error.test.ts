// @vitest-environment node
import { captureException, flush } from "@sentry/nextjs";
import { after } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { reportServerError } from "..";
import { getErrorTrackerOptions } from "../error-tracker-options";
import { scrubErrorEvent } from "../scrub-error-event";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn(), flush: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn((task: () => unknown) => task()) }));

const DSN = "https://public@o0.ingest.example/1";
const FLUSH_TIMEOUT_MS = 2000;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

describe("without a DSN", () => {
  // implements FR-12 of pre-deploy-security-hardening: not configured
  it("has no tracker options and sends nothing", () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "");

    reportServerError(new Error("boom"));

    expect(getErrorTrackerOptions()).toBeNull();
    expect(captureException).not.toHaveBeenCalled();
    expect(after).not.toHaveBeenCalled();
  });
});

describe("with a DSN", () => {
  // implements FR-12 of pre-deploy-security-hardening
  it("captures the error and keeps the function alive until it is delivered", () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", DSN);
    const error = new Error("boom");

    reportServerError(error);

    expect(captureException).toHaveBeenCalledExactlyOnceWith(error);
    expect(after).toHaveBeenCalledOnce();
    expect(flush).toHaveBeenCalledExactlyOnceWith(FLUSH_TIMEOUT_MS);
  });

  // implements FR-12, NFR-2 of pre-deploy-security-hardening: errors only, nothing about the reader
  it("collects nothing about the reader, scrubs every event and samples no trace or replay", () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", DSN);

    const options = getErrorTrackerOptions();

    expect(options).toMatchObject({
      dsn: DSN,
      beforeSend: scrubErrorEvent,
      maxBreadcrumbs: 0,
      sendClientReports: false,
    });
    // The whole object: a category dropped from it would be collected again.
    expect(options?.dataCollection).toEqual({
      userInfo: false,
      cookies: false,
      httpHeaders: false,
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
      genAI: { inputs: false, outputs: false },
      queues: false,
      graphQL: { document: false, variables: false },
    });
    expect(options).not.toHaveProperty("tracesSampleRate");
    expect(options).not.toHaveProperty("replaysOnErrorSampleRate");
  });
});
