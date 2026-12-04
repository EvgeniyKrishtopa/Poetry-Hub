import { Suspense, type ReactElement } from "react";

import { CookieConsentContent } from "./CookieConsentContent";

/**
 * What the root layout renders: the consent panel's own Suspense boundary, with an empty fallback. The cookie is
 * request-time data, so it is read only inside it and every page keeps its prerendered shell.
 */
export function CookieConsent(): ReactElement {
  return (
    <Suspense fallback={null}>
      <CookieConsentContent />
    </Suspense>
  );
}
