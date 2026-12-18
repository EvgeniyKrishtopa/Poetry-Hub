# 0033. The cookie consent answer lives in a first-party cookie

## Status

Superseded by 0035 (2026-12-18). Accepted 2026-12-04.

## Context

Google Analytics and activity metrics are planned, and they need the visitor's permission before they run
(`add-cookie-consent`; an engineering reading of GDPR and the ePrivacy directive, not legal advice). The answer has to
be known on the server, for guests too, so that a future script can be left out of the page and the panel does not
flash.

## Decision

1. The answer is kept in a first-party cookie `cookie_consent`: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in
   production, 180 days. It holds only the consent version, whether analytics is allowed, and the time of the answer.
2. The server reads it, and Server Actions write and remove it. Only `features/cookie-consent/dal/consent-cookie.ts`
   touches the cookie. There is no client store: setting or deleting the cookie re-renders the page on the server.
3. A missing, unreadable, or other-version value counts as no answer: the panel is shown and analytics is refused.
   Raising the version asks every visitor again, as the change that connects an analytics tool must.

## Consequences

**Positive**

- One source of truth, available to every server render, with nothing in the database and no new dependency.
- `HttpOnly`, since nothing in the browser reads the answer.

**Negative**

- No server-side proof of consent: nothing records who answered or when beyond the visitor's own cookie.
- Every page has a second request-time part, behind its own Suspense boundary.
- The answer belongs to a browser, not an account: another device asks again.

## Alternatives Considered

- `localStorage` — rejected: invisible to the server, so the panel flashes and a script tag cannot be decided on the
  server.
- A Supabase table — rejected: guests have no row, and nothing needs a proof log today.
- A consent management platform — rejected: cost and a third-party script for two buttons.
- A Zustand flag shared by the footer and the panel — rejected: a second source of truth next to the cookie.
