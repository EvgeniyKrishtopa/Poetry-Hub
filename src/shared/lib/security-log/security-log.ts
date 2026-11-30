import "server-only";

import type { SecurityEvent, SecurityEventSource } from "./security-log.types";

/** What tells a security line apart from every other log line. */
const SECURITY_LOG_KIND = "security";

/** Writes one JSON line for a security event. It takes no free text, so no input can reach the log. */
export function logSecurityEvent(event: SecurityEvent, source: SecurityEventSource): void {
  const line = JSON.stringify({ kind: SECURITY_LOG_KIND, event, source });
  console.warn(line);
}
