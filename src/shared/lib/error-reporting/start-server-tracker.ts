// No `server-only` here: only `src/instrumentation.ts` imports this, outside the React server layer that marker needs.
import { httpIntegration, init } from "@sentry/nextjs";

import { getErrorTrackerOptions } from "./error-tracker-options";

/** Sends a session when the process starts; only errors may be sent. */
const PROCESS_SESSION_INTEGRATION = "ProcessSession";

/**
 * Drops an event identical to the one before it, so a failure that repeats, such as a cached read failing again after
 * its entry goes stale, would arrive once and look over.
 */
const REPEAT_FILTER_INTEGRATION = "Dedupe";

/** Starts the Node server's error tracker; without a DSN nothing starts. */
export function startServerTracker(): void {
  const options = getErrorTrackerOptions();
  if (options === null) return;

  // The default HTTP integration counts every request as a session, so a copy without sessions replaces it.
  const httpWithoutSessions = httpIntegration({ sessions: false });

  const replacedOrDropped = [PROCESS_SESSION_INTEGRATION, REPEAT_FILTER_INTEGRATION, httpWithoutSessions.name];

  init({
    ...options,
    integrations: (defaults) => [
      ...defaults.filter((integration) => !replacedOrDropped.includes(integration.name)),
      httpWithoutSessions,
    ],
  });
}
