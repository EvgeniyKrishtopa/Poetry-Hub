import { z } from "zod";

import { CONSENT_CHOICE, CONSENT_VERSION } from "./cookie-consent.constants";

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

/** `undefined` for text that is not JSON: the cookie is the visitor's to edit. */
function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

/** The valid current answer in a cookie value, or `null` for a missing, unreadable, or other-version one. */
export function parseConsentRecord(value: string | undefined): ConsentRecord | null {
  if (!value) return null;
  const json = parseJson(value);
  const parsed = consentRecordSchema.safeParse(json);
  if (!parsed.success) return null;
  const isCurrentVersion = parsed.data.version === CONSENT_VERSION;
  return isCurrentVersion ? parsed.data : null;
}

export function buildConsentRecord(choice: ConsentChoice, decidedAt: Date): ConsentRecord {
  const analytics = choice === CONSENT_CHOICE.all;
  const decidedAtText = decidedAt.toISOString();
  return { version: CONSENT_VERSION, analytics, decidedAt: decidedAtText };
}
