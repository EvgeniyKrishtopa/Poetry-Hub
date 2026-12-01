import "server-only";

import { captureException, flush } from "@sentry/nextjs";
import { after } from "next/server";

import { getErrorTrackerOptions } from "./error-tracker-options";

/** How long a serverless function stays alive to deliver an event. */
const FLUSH_TIMEOUT_MS = 2000;

/**
 * Sends a server error to the tracker, scrubbed by its `beforeSend`; does nothing without a DSN. The delivery waits in
 * `after()`, so it never delays the response.
 */
export function reportServerError(error: unknown): void {
  if (getErrorTrackerOptions() === null) return;

  captureException(error);
  try {
    after(() => flush(FLUSH_TIMEOUT_MS));
  } catch {
    // No request to wait for, such as during a build: `captureException` has already started the SDK's own send.
  }
}
