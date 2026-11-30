import { init } from "@sentry/nextjs";

import { getErrorTrackerOptions } from "./shared/lib/error-reporting/error-tracker-options";

/** Sends a session for every page view; only errors may be sent. */
const BROWSER_SESSION_INTEGRATION = "BrowserSession";

// Next runs this before the app's own code in the browser. Without a DSN nothing starts.
const options = getErrorTrackerOptions();

if (options !== null) {
  init({
    ...options,
    integrations: (defaults) => defaults.filter((integration) => integration.name !== BROWSER_SESSION_INTEGRATION),
  });
}
