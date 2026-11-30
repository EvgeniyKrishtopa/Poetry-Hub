import type { init } from "@sentry/nextjs";

import { scrubErrorEvent } from "./scrub-error-event";

type InitOptions = NonNullable<Parameters<typeof init>[0]>;

/**
 * The options the browser and the server start the tracker with, or null when no DSN is set (the tracker is off).
 * Errors only: no sample rate for traces or replays is set. Sentry 11 collects cookies, headers, bodies and the user
 * unless told not to, so each is switched off here, and `beforeSend` scrubs whatever still arrives.
 */
export function getErrorTrackerOptions(): InitOptions | null {
  // A literal access: Next inlines it into the browser bundle at build time.
  const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return null;

  return {
    dsn,
    dataCollection: {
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
    },
    maxBreadcrumbs: 0,
    sendClientReports: false,
    beforeSend: scrubErrorEvent,
  };
}
