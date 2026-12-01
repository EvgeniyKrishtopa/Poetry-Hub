import { captureException } from "@sentry/nextjs";

import { isBrowserOnline } from "@/shared/lib/network/use-connection-status";

import { getErrorTrackerOptions } from "./error-tracker-options";

/**
 * The browser's counterpart of `reportServerFailure`, for a Server Action call that rejects and that the caller
 * catches. Client-safe: import it by this subpath, since the module's index is server-only. It logs the line and sends
 * the error itself, whose name and message say what the line cannot; the tracker's `beforeSend` scrubs and masks it.
 * A visitor's own lost connection is not sent.
 */
export function reportRejectedCall(line: string, error: unknown): void {
  console.error(line);
  if (getErrorTrackerOptions() === null || !isBrowserOnline()) return;

  captureException(error);
}
