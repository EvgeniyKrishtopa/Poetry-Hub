// @vitest-environment node
import { captureException } from "@sentry/nextjs";
import { after } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "..";

vi.mock("@sentry/nextjs", () => ({ captureException: vi.fn(), flush: vi.fn() }));
vi.mock("next/server", () => ({ after: vi.fn() }));

const DSN = "https://public@o0.ingest.example/1";
const LINE = "[poems] read author poems failed: unavailable";

const logged = vi.spyOn(console, "error");

beforeEach(() => {
  logged.mockImplementation(() => {});
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: the server reporter
describe("reportServerFailure", () => {
  it("logs the line and sends it as a HandledFailure with no cause", () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", DSN);

    reportServerFailure(LINE);

    expect(logged).toHaveBeenCalledExactlyOnceWith(LINE);
    expect(captureException).toHaveBeenCalledOnce();
    const [sent] = vi.mocked(captureException).mock.calls[0];
    expect(sent).toBeInstanceOf(Error);
    expect(sent).toMatchObject({ name: "HandledFailure", message: LINE });
    expect(sent).not.toHaveProperty("cause");
  });

  it("only logs the line without a DSN", () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", "");

    reportServerFailure(LINE);

    expect(logged).toHaveBeenCalledExactlyOnceWith(LINE);
    expect(captureException).not.toHaveBeenCalled();
  });

  it("still captures, and does not fail the call, when after() throws", () => {
    vi.stubEnv("NEXT_PUBLIC_SENTRY_DSN", DSN);
    vi.mocked(after).mockImplementationOnce(() => {
      throw new Error("`after` was called outside a request scope");
    });

    expect(() => reportServerFailure(LINE)).not.toThrow();
    expect(captureException).toHaveBeenCalledOnce();
  });
});
