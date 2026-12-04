import { z } from "zod";

import { CONSENT_CHOICE } from "./cookie-consent.constants";

/** The stored answer, exactly as the cookie holds it: no extra field, and nothing that identifies the visitor. */
export const consentRecordSchema = z.strictObject({
  version: z.number().int(),
  analytics: z.boolean(),
  decidedAt: z.iso.datetime(),
});

export type ConsentRecord = Readonly<z.infer<typeof consentRecordSchema>>;

export type ConsentChoice = (typeof CONSENT_CHOICE)[keyof typeof CONSENT_CHOICE];

/** Success is explicit: anything else a caller gets back from a consent action is a failure. */
export interface CookieConsentActionResult {
  readonly ok: true;
}

/** The valid current answer in a cookie value, or `null` for a missing, unreadable, or other-version one. */
export function parseConsentRecord(value: string | undefined): ConsentRecord | null {
  void value;
  throw new Error("not implemented");
}

export function buildConsentRecord(choice: ConsentChoice, decidedAt: Date): ConsentRecord {
  void choice;
  void decidedAt;
  throw new Error("not implemented");
}
