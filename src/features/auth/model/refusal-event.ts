// A type-only import: erased, so `model/` takes no server code.
import type { SecurityEvent } from "@/shared/lib/security-log";

import type { AuthFailure } from "./auth.types";

type RefusalEvent = Extract<SecurityEvent, "captcha-refused" | "rate-limited">;

/**
 * The security event of a captcha or rate-limit refusal, or null for any other failure. Such a refusal writes only
 * this line, never a failed sign-in as well.
 */
export function toRefusalEvent(failure: AuthFailure): RefusalEvent | null {
  if (failure === "captcha") return "captcha-refused";
  if (failure === "rate-limited") return "rate-limited";
  return null;
}

/** The sign-in failures that are a refused sign-in; an outage or an unreadable answer is not one. */
const REFUSED_SIGN_IN: ReadonlySet<AuthFailure> = new Set(["invalid-credentials", "restricted", "email-not-confirmed"]);

/** The security event of a failed password sign-in, or null when nothing should be logged. */
export function toSignInEvent(failure: AuthFailure): RefusalEvent | "sign-in-failed" | null {
  if (REFUSED_SIGN_IN.has(failure)) return "sign-in-failed";
  return toRefusalEvent(failure);
}
