import "server-only";

import { createActionClient } from "@/shared/lib/safe-action/create-action-client";

import { COOKIE_CONSENT_COPY } from "../model/cookie-consent-messages";

export const cookieConsentActionClient = createActionClient({
  logPrefix: "cookie-consent",
  genericMessage: COOKIE_CONSENT_COPY.saveFailed,
});
