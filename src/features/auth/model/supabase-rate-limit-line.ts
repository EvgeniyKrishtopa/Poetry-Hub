import { SUPABASE_ERROR_CODE_PATTERN } from "./google-log-line";
import { readErrorProperty } from "./read-error-property";

/** The auth forms whose Supabase call can be rate limited. */
export type RateLimitedOperation = "sign-in" | "sign-up" | "recovery-request" | "update-password";

/** The auth forms that call Supabase; sign-out is never answered with a limit of its own. */
export type AuthFormOperation = RateLimitedOperation | "sign-out";

/**
 * The log line of a 429 from Supabase on an auth form: every call comes from the app server, so the limit stops the
 * whole site. The operation, the status and Supabase's error code only.
 */
export function getSupabaseRateLimitLine(operation: RateLimitedOperation, error: unknown): string {
  const status = readErrorProperty(error, "status");
  const code = readErrorProperty(error, "code");
  const statusText = typeof status === "number" ? ` status=${status}` : "";
  const isSupabaseCode = typeof code === "string" && SUPABASE_ERROR_CODE_PATTERN.test(code);
  const codeText = isSupabaseCode ? ` code=${code}` : "";
  return `[auth] rate limited by supabase: operation=${operation}${statusText}${codeText}`;
}
