import "server-only";

import { reportServerFailure } from "@/shared/lib/error-reporting";
import { logSecurityEvent } from "@/shared/lib/security-log";
import { SupabaseConfigError } from "@/shared/lib/supabase";
import { classifySupabaseError, isReportedSupabaseFailure } from "@/shared/lib/supabase/classify-error";

import type { AdminFailure } from "../model/admin.types";

// A log line carries the operation and the failure kind only, never an email, an id, a title or a path (NFR-6).
// The feature's own copy of its siblings' write-log helpers: the features don't import each other.

/** SQLSTATE `assert_admin()` raises for a caller who is not an admin (design D2). */
const INSUFFICIENT_PRIVILEGE = "42501";

const HTTP_UNAUTHORIZED = 401;

/** A loggable label: the error class name, or the PostgREST code. Never a message: it can quote row values. */
function describeError(error: unknown): string {
  if (error instanceof Error) return error.name;
  if (typeof error === "object" && error !== null && "name" in error && typeof error.name === "string") {
    return error.name;
  }
  if (typeof error === "object" && error !== null && "code" in error) {
    return typeof error.code === "string" && error.code !== "" ? `PostgrestError ${error.code}` : "PostgrestError";
  }
  return typeof error;
}

function readCode(error: unknown): unknown {
  return typeof error === "object" && error !== null && "code" in error ? error.code : undefined;
}

function readStatus(error: unknown): unknown {
  return typeof error === "object" && error !== null && "status" in error ? error.status : undefined;
}

/**
 * A refused admin check (42501 with a session the database recognised) is `forbidden`; the same code behind a 401 is an
 * ended session, which Supabase's own classifier already reads as `unauthenticated`, so it is left to it.
 */
function classifyAdminError(error: unknown): AdminFailure {
  const isRefused = readCode(error) === INSUFFICIENT_PRIVILEGE && readStatus(error) !== HTTP_UNAUTHORIZED;
  return isRefused ? "forbidden" : classifySupabaseError(error);
}

/** A refused admin check is expected, so it is never sent. */
function writeFailureLine(operation: string, error: unknown, failure: AdminFailure): void {
  // The proxy already logs a missing config on every request.
  if (error instanceof SupabaseConfigError) return;

  const label = describeError(error);
  const line = `[admin] ${operation} failed: ${label} (${failure})`;
  if (failure !== "forbidden" && isReportedSupabaseFailure(failure, "session")) reportServerFailure(line);
  else console.error(line);
}

/** Logs `[admin] <operation> failed: <label> (<kind>)`, and sends it to the tracker when unexpected. */
export function logFailure(operation: string, error: unknown): void {
  const failure = classifyAdminError(error);
  writeFailureLine(operation, error, failure);
}

/** Logs the failure and classifies it for the caller; a refused admin check also writes its security line. */
export function toAdminFailure(operation: string, error: unknown): AdminFailure {
  const failure = classifyAdminError(error);
  writeFailureLine(operation, error, failure);
  if (failure === "forbidden") logSecurityEvent("admin-refused", "admin");
  return failure;
}

/**
 * A PostgREST error with the response status merged in: postgrest-js keeps the status on the response, so without it a
 * 401, a 5xx or a network failure (status 0) would classify as `unknown`. Only the code is kept: the message and details
 * can quote the row.
 */
export function withStatus(
  error: { readonly code?: string },
  status: number,
): { readonly code?: string; readonly status: number } {
  return { code: error.code, status };
}
