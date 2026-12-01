import "server-only";

import { reportServerError } from "./report-server-error";

/** The name that tells a handled failure from a throw in the tracker's issue list. */
const HANDLED_FAILURE_NAME = "HandledFailure";

/**
 * Logs a failure the app answers itself, and sends it to the tracker. The event's message is the line, so a line holds
 * no reader data, and its reason and status sit in the line itself with no quotes, which masking would hide. The caught
 * value is not passed on, not even as `cause`: its message can quote row values.
 */
export function reportServerFailure(line: string): void {
  console.error(line);
  const failure = new Error(line);
  failure.name = HANDLED_FAILURE_NAME;
  reportServerError(failure);
}
