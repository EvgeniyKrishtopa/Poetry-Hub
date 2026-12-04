"use server";

import { z } from "zod";

import { removeConsent, writeConsent } from "../dal/consent-cookie";
import { buildConsentRecord, type CookieConsentActionResult } from "../model/consent-record";
import { CONSENT_CHOICE } from "../model/cookie-consent.constants";

import { cookieConsentActionClient } from "./action-client";

const saveConsentSchema = z.object({ choice: z.enum(CONSENT_CHOICE) });

/** Open to everyone: it changes only the caller's own cookie. */
export const saveConsentAction = cookieConsentActionClient
  .inputSchema(saveConsentSchema)
  .action(async ({ parsedInput }): Promise<CookieConsentActionResult> => {
    const decidedAt = new Date();
    const record = buildConsentRecord(parsedInput.choice, decidedAt);
    await writeConsent(record);
    return { ok: true };
  });

export const resetConsentAction = cookieConsentActionClient.action(
  async (): Promise<CookieConsentActionResult> => {
    await removeConsent();
    return { ok: true };
  },
);
