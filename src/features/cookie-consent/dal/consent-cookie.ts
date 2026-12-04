import "server-only";

import { cookies } from "next/headers";

import { parseConsentRecord, type ConsentRecord } from "../model/consent-record";
import { CONSENT_COOKIE_NAME, CONSENT_MAX_AGE_SECONDS } from "../model/cookie-consent.constants";

/** The only module that reads or writes the consent cookie. */
export async function readConsent(): Promise<ConsentRecord | null> {
  const store = await cookies();
  // By value, never `has()`: a cookie deleted in this request is still in the store, with an empty value.
  const cookie = store.get(CONSENT_COOKIE_NAME);
  return parseConsentRecord(cookie?.value);
}

export async function writeConsent(record: ConsentRecord): Promise<void> {
  const store = await cookies();
  const value = JSON.stringify(record);
  const isProduction = process.env.NODE_ENV === "production";
  store.set(CONSENT_COOKIE_NAME, value, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    secure: isProduction,
    maxAge: CONSENT_MAX_AGE_SECONDS,
  });
}

export async function removeConsent(): Promise<void> {
  const store = await cookies();
  store.delete(CONSENT_COOKIE_NAME);
}
