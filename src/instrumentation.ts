import { captureRequestError } from "@sentry/nextjs";

/** Next calls it once per server instance. */
export async function register(): Promise<void> {
  // Next compiles this file for the Edge runtime too, where the Node tracker does not exist; the import stays inside
  // this block so that build leaves it out. The app has no Edge code of its own.
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const { startServerTracker } = await import("./shared/lib/error-reporting/start-server-tracker");
    startServerTracker();
  }
}

/** Errors thrown while rendering or in a route handler. Does nothing while the tracker is not started. */
export const onRequestError = captureRequestError;
