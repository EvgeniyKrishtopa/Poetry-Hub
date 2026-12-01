import { captureException } from "@sentry/nextjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportRejectedCall } from "../report-rejected-call";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

const DSN = "https://public@o0.ingest.example/1";
const LINE = "[contact] action call rejected: TypeError";
const ERROR = new TypeError("Failed to fetch");

const logged = vi.spyOn(console, "error");
const online = vi.spyOn(navigator, "onLine", "get");

beforeEach(() => {
  logged.mockImplementation(() => {});
  online.mockReturnValue(true);
  vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", DSN);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

// implements FR-19, NFR-2 of pre-deploy-security-hardening: the browser reporter
describe("reportRejectedCall", () => {
  it("logs the line and sends the error itself, with nothing beside it", () => {
    reportRejectedCall(LINE, ERROR);

    expect(logged).toHaveBeenCalledExactlyOnceWith(LINE);
    expect(captureException).toHaveBeenCalledExactlyOnceWith(ERROR);
  });

  it("only logs the line while the browser is offline", () => {
    online.mockReturnValue(false);

    reportRejectedCall(LINE, ERROR);

    expect(logged).toHaveBeenCalledExactlyOnceWith(LINE);
    expect(captureException).not.toHaveBeenCalled();
  });

  it("only logs the line without a DSN", () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "");

    reportRejectedCall(LINE, ERROR);

    expect(logged).toHaveBeenCalledExactlyOnceWith(LINE);
    expect(captureException).not.toHaveBeenCalled();
  });
});
