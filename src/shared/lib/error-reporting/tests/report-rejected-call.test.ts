import { captureException } from "@sentry/nextjs";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportRejectedCall } from "../report-rejected-call";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn() }));

const DSN = "https://public@o0.ingest.example/1";
const OPERATION = "[contact] action call rejected";
const LINE = `${OPERATION}: TypeError`;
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
    reportRejectedCall(OPERATION, ERROR);

    expect(logged).toHaveBeenCalledExactlyOnceWith(LINE);
    expect(captureException).toHaveBeenCalledExactlyOnceWith(ERROR);
  });

  it("ends the line with the detail when one is given", () => {
    reportRejectedCall(OPERATION, ERROR, "(online: true)");

    expect(logged).toHaveBeenCalledExactlyOnceWith(`${LINE} (online: true)`);
  });

  it("names the type of a rejection that is not an Error, never its text", () => {
    reportRejectedCall(OPERATION, "text for anna.lis@example.com");

    expect(logged).toHaveBeenCalledExactlyOnceWith(`${OPERATION}: string`);
  });

  it("only logs the line while the browser is offline", () => {
    online.mockReturnValue(false);

    reportRejectedCall(OPERATION, ERROR);

    expect(logged).toHaveBeenCalledExactlyOnceWith(LINE);
    expect(captureException).not.toHaveBeenCalled();
  });

  it("only logs the line without a DSN", () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "");

    reportRejectedCall(OPERATION, ERROR);

    expect(logged).toHaveBeenCalledExactlyOnceWith(LINE);
    expect(captureException).not.toHaveBeenCalled();
  });
});
