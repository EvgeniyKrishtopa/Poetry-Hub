import type { ReactElement } from "react";

import { readConsent } from "../../dal/consent-cookie";
import { CookieConsentPanel } from "../CookieConsentPanel/CookieConsentPanel";

/** The panel only for a request that carries no valid answer. */
export async function CookieConsentContent(): Promise<ReactElement | null> {
  const consent = await readConsent();
  if (consent !== null) return null;

  return <CookieConsentPanel />;
}
