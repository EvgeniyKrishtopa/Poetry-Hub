// @vitest-environment node
import { captureException, flush, init, type ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";

const DSN = "https://public@o0.ingest.example/1";
const FLUSH_TIMEOUT_MS = 2000;
const LONG_MESSAGE = "word ".repeat(1000);

describe("the SDK before masking", () => {
  // implements NFR-2 of pre-deploy-security-hardening: a message cut before `beforeSend` could end in half a value
  it("hands beforeSend the whole message", async () => {
    const received: ErrorEvent[] = [];
    init({
      dsn: DSN,
      defaultIntegrations: false,
      // Keeps the event and drops it, so nothing is sent.
      beforeSend: (event) => {
        received.push(event);
        return null;
      },
    });

    captureException(new Error(LONG_MESSAGE));
    await flush(FLUSH_TIMEOUT_MS);

    expect(received[0]?.exception?.values?.[0]?.value).toHaveLength(LONG_MESSAGE.length);
  });
});
