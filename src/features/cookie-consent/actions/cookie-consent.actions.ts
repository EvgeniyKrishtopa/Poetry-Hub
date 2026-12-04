"use server";

import { z } from "zod";

import { CONSENT_CHOICE } from "../model/cookie-consent.constants";
import type { CookieConsentActionResult } from "../model/consent-record";

import { cookieConsentActionClient } from "./action-client";

const saveConsentSchema = z.object({ choice: z.enum(CONSENT_CHOICE) });

/** Open to everyone: it changes only the caller's own cookie. */
export const saveConsentAction = cookieConsentActionClient
  .inputSchema(saveConsentSchema)
  .action(async ({ parsedInput }): Promise<CookieConsentActionResult> => {
    void parsedInput;
    throw new Error("not implemented");
  });

export const resetConsentAction = cookieConsentActionClient.action(
  async (): Promise<CookieConsentActionResult> => {
    throw new Error("not implemented");
  },
);
