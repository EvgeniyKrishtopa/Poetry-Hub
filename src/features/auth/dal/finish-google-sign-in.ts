import "server-only";

import { reportServerFailure } from "@/shared/lib/error-reporting";
import { logSecurityEvent } from "@/shared/lib/security-log";
import { createSupabaseServerClient } from "@/shared/lib/supabase/server";

import { describeAuthOutage } from "../model/auth-outage";
import type { GoogleCallbackParams, GoogleFailureReason, GoogleSignInResult } from "../model/auth.types";
import { classifyGoogleCallbackError } from "../model/classify-google-callback-error";
import { didAccountExist } from "../model/did-account-exist";
import { getGoogleLogLine } from "../model/google-log-line";

/**
 * A refusal ends without a session. A cancel is the visitor's own choice and logs nothing (NFR-G1). `isReported` sends
 * the line to the error tracker too: only for a failure the server's own call established, never for what the callback
 * address says, since anyone can open it.
 */
function refuse(
  reason: GoogleFailureReason,
  errorCode: string | null | undefined,
  isReported: boolean,
): GoogleSignInResult {
  if (reason !== "cancelled") {
    const line = getGoogleLogLine(reason, errorCode);
    if (isReported) reportServerFailure(line);
    else console.error(line);
  }
  // A restricted account's sign-in; a cancel and an outage are not failed sign-ins.
  if (reason === "blocked") logSecurityEvent("sign-in-failed", "auth");
  return { ok: false, reason };
}

/**
 * The exchange's own error, classified like the callback's parameters: only its code is read, never its text. An
 * outage is reported; a code Supabase refuses came from the address.
 */
function refuseExchange(error: { readonly code?: string; readonly name?: string }): GoogleSignInResult {
  const errorCode = error.code ?? null;
  const reason = classifyGoogleCallbackError({ error: null, errorCode, errorDescription: null });
  const isOutage = describeAuthOutage(error) !== null;
  // An outage often carries no code: the error's class name then says what the line is about.
  const detail = error.code ?? (isOutage ? error.name : undefined);
  return refuse(reason, detail, isOutage);
}

/** The name of whatever the exchange threw: a class name, never a message that could hold the code or a token. */
function thrownName(error: unknown): string {
  return error instanceof Error ? error.name : typeof error;
}

/**
 * Finishes a Google sign-in: exchanges the callback's `code` for a session, or classifies its `error`.
 * On success the server client's `setAll` has written the session cookies. Never throws: a missing config
 * or an outage is `failed`. Stays in `dal/`, never `actions/`: a `"use server"` export would be a publicly
 * callable endpoint (google-sign-in design D3).
 */
export async function finishGoogleSignIn(params: GoogleCallbackParams): Promise<GoogleSignInResult> {
  if (params.error !== null) {
    const reason = classifyGoogleCallbackError(params);
    return refuse(reason, params.errorCode, false);
  }

  if (params.code === null || params.code === "") return refuse("failed", null, false);

  try {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(params.code);
    if (error) return refuseExchange(error);

    const accountExisted = didAccountExist(data.user);
    return { ok: true, accountExisted };
  } catch (error) {
    // A missing config (SupabaseConfigError) or an outage: logged by class name only.
    const name = thrownName(error);
    return refuse("failed", name, true);
  }
}
