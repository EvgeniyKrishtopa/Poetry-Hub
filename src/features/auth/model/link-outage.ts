import { HTTP_SERVER_ERROR, HTTP_TOO_MANY_REQUESTS } from "./auth.constants";
import { readErrorProperty } from "./read-error-property";

/** `auth-js` reports a request that never got a response as status 0. */
const NO_RESPONSE_STATUS = 0;

/**
 * What to log when `verifyOtp` returned an error that is an outage, not a refused link: no status, a 5xx or a 429.
 * `null` for any other answer, which means the link itself was refused.
 */
export function describeLinkOutage(error: unknown): string | null {
  const status = readErrorProperty(error, "status");
  const reason = error instanceof Error ? error.name : typeof error;
  if (typeof status !== "number" || status === NO_RESPONSE_STATUS) return `reason=${reason}`;
  if (status < HTTP_SERVER_ERROR && status !== HTTP_TOO_MANY_REQUESTS) return null;
  return `reason=${reason} status=${status}`;
}
