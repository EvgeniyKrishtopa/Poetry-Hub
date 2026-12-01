"use server";

import { siteConfig } from "@/shared/config/site";
import { reportServerFailure } from "@/shared/lib/error-reporting";
import { logSecurityEvent } from "@/shared/lib/security-log";
import { sendTelegramMessage } from "@/shared/lib/telegram";
import { verifyTurnstileToken } from "@/shared/lib/turnstile";

import { CONTACT_STATUS, HONEYPOT_FIELD } from "../model/contact.constants";
import { contactMessageSchema } from "../model/contact.schema";
import type { ContactSendResult } from "../model/contact.types";
import { formatContactMessage } from "../model/format-contact-message";

import { contactActionClient } from "./action-client";

/** Open to everyone: it reads no session. */
export const sendContactMessageAction = contactActionClient
  .inputSchema(contactMessageSchema)
  .action(async ({ parsedInput }): Promise<ContactSendResult> => {
    // A bot filled the hidden field: answer as on success so it learns nothing, and send nothing.
    if (parsedInput[HONEYPOT_FIELD]) return { status: CONTACT_STATUS.sent };

    // Nothing is sent without an accepted check: a missing secret or an unreachable verifier refuses too.
    const captcha = await verifyTurnstileToken(parsedInput.captchaToken ?? "");
    if (!captcha.ok) {
      // A rejected token is a refusal; anything else is an outage of ours, logged with the reason only. The token and
      // the submitted values never reach a log.
      if (captcha.reason === "rejected") logSecurityEvent("captcha-refused", "contact");
      else reportServerFailure(`[contact] captcha not checked: reason=${captcha.reason}`);
      return { status: CONTACT_STATUS.failed };
    }

    const result = await sendTelegramMessage(formatContactMessage(parsedInput, siteConfig.name));
    if (!result.ok) {
      // Only the reason and status: the submitted values are visitor data (NFR-2).
      const statusText = result.status === undefined ? "" : ` status=${result.status}`;
      reportServerFailure(`[contact] send failed: reason=${result.reason}${statusText}`);
      return { status: CONTACT_STATUS.failed };
    }
    return { status: CONTACT_STATUS.sent };
  });
