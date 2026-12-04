# Design

## Context

See proposal.md. Constraints: Cache Components (a cookie read must sit inside `<Suspense>`); the header already reads
the session that way (ADR 0004); there is no browser Supabase client and auth cookies are `HttpOnly`; `SiteFooter` is
a cached Server Component that cannot read cookies.

## Goals / Non-Goals

**Goals:** one server-owned source of truth for the answer; no client store; static shells stay prerendered.

**Non-Goals:** a consent library or third-party consent platform; a reader API for analytics (added with its first
consumer).

## Decisions

### D1. The answer lives in a first-party cookie

A cookie reaches the server with every request, survives restarts, works for guests, and expires by itself.
Rejected: `localStorage` (invisible to the server, so the panel flashes and a future script tag cannot be decided on
the server); a Supabase table (guests have no row, and nothing needs a proof log today); a consent platform
(cost and a third-party script for two buttons). Recorded as ADR 0033.

Value: JSON `{ "version": 1, "analytics": boolean, "decidedAt": ISO string }`, parsed with a strict Zod schema (unknown keys rejected, `decidedAt` an ISO date-time). The version
is a named constant; raising it asks everyone again.

### D2. Server reads, Server Actions write

Feature `src/features/cookie-consent/`:

- `model/`: constants (cookie name, version, lifetime, panel id), messages, the record schema with a pure parse and a
  pure build function, the choice type.
- `dal/consent-cookie.ts` (server-only): read, write, remove through `cookies()`; the only module that touches the
  cookie.
- `actions/`: a next-safe-action client from `shared/lib/safe-action`; `saveConsentAction` (input: the choice enum)
  and `resetConsentAction` (no input). No session, no database, no write limit: the action changes only the caller's
  own cookie.
- `components/CookieConsent/`: the exported Server Component, a plain wrapper
  `<Suspense fallback={null}><CookieConsentContent /></Suspense>` (the shape of auth's `SignedOutOnly`): the
  boundary belongs to the feature, not to the route file.
- `components/CookieConsent/CookieConsentContent.tsx`: Server Component; reads the answer and renders the panel only when there is none.
- `components/CookieConsentPanel/`: Client Component; the two buttons, pending and failure states.
- `components/CookieSettingsButton/`: Client Component; the footer trigger, takes `triggerClassName` like
  `ContactDialog`.
- `index.ts` exports `CookieConsent` and `CookieSettingsButton` only.

`site-footer` rendering `CookieSettingsButton` is a second client-side cross-feature import, so the exception in
`docs/architecture.md` is widened to name both footer buttons. cookie-consent never imports `site-footer`: the link
class arrives as `triggerClassName`.

Both client callers count only an explicit success result as success. Everything else shows the failure alert: a
result carrying `serverError` or `validationErrors`, and a rejected call. The rejected
call goes through `reportRejectedCall` (ADR 0030) with the labels `[cookie-consent] save call rejected` and
`[cookie-consent] reset call rejected`. A thrown server error is already reported by the action client. A rejected
input (`validationErrors`) is not reported: anyone can send it at will.

`HttpOnly` is possible because nothing in the browser reads the answer. Setting or deleting a cookie in a Server Action
makes Next re-render the current route in the same response, so the panel appears or disappears with no client state
and no `refresh()` call.

Confirmed by the task 1.1 spike (2026-12-04, Next 16.4.6; Next's docs, then a throwaway probe: a cookie-reading
Suspense part in the root layout, driven by Playwright against `next dev` and a production build). Both setting and
deleting a cookie re-rendered that part in the action's response. Text typed on `/login` stayed in the same DOM node.
An unsaved edit-page draft stayed, on the page itself and while the page was hidden (return by link and by Back), for
both a set and a delete. Within the request that deletes it, the cookie is still in the store with an empty value, so
"no answer" must be decided by parsing the value, never by `has()`.

Rejected: a Zustand `isOpen` flag shared by footer and panel. It adds a second source of truth next to the cookie.

#### Flows

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Server (cookie-consent)
  B->>S: page request (cookies)
  S->>S: dal reads cookie_consent, model parses it
  alt valid answer
    S-->>B: page without panel
  else missing, junk, or other version
    S-->>B: page, panel streamed into it
  end
```

```mermaid
sequenceDiagram
  participant B as Panel or footer button
  participant A as Server Action
  B->>A: saveConsentAction(choice) / resetConsentAction()
  alt saved or removed
    A->>A: dal sets or deletes cookie_consent
    A-->>B: result + re-rendered route (panel gone, or shown)
    Note over B: after reset only: focus the panel once the transition commits
  else unknown choice
    A-->>B: validationErrors, no cookie written, not reported
    B->>B: failure alert, buttons enabled
  else unexpected throw
    A-->>B: serverError (generic), reported by the action client
    B->>B: failure alert, buttons enabled
  else call rejected (offline)
    A--xB: no response
    B->>B: reportRejectedCall, failure alert, buttons enabled
  end
```

### D3. Placement: after the footer, sticky to the bottom

The root layout renders `<CookieConsent />` after `SiteFooter`; its Suspense boundary is inside the feature (D2). `position: sticky;
bottom: 0` keeps the panel at the bottom of the viewport while scrolling and lets it rest below the footer at the end
of the page, so it never hides content for good (`fixed` would need a measured spacer). It is a `<section>` labelled
by its heading, not a `<dialog>`: nothing is trapped or inert.

The footer's failure alert sits under the navigation items (approved mockup). `CookieSettingsButton` stays one component
that `SiteFooter` places in the navigation list, so the alert's placement is the footer list's layout concern.

### D4. Focus after «Настройки cookie»

If the panel is in the document (found by its id), the button only focuses it and calls nothing. Otherwise it runs the reset inside a transition and, once the transition has settled (the re-rendered tree is
committed), focuses the panel by its id (`tabIndex={-1}`). No store or timer. After the answer to a panel the visitor reached
through the button (reappeared after a reset, or already on screen and only focused), focus returns to that button; a first-visit answer moves no focus.
The two tell each other apart through `components/consent-focus.ts`: focusing the panel from the button marks the
panel's element, so the mark goes away with the panel; after a saved answer to a marked panel, the panel focuses the
button by its id. The button renders its own list items, so its failure alert takes a row under the whole navigation.

## Risks / Trade-offs

- [The panel is last in DOM order, so keyboard users reach it last] → it is a named region; accepted for a
  non-blocking panel.
- [Opening settings removes the old answer even if the visitor then ignores the panel] → the safe direction: no answer
  counts as refusal.
- [The sticky panel can cover controls in existing browser replay scenarios at narrow widths] → web-qa checks; only the
  scenarios the panel breaks get a step that answers it.
- [An answer or a reset re-renders the current route, and might drop hidden pages Next keeps mounted, with an unsaved
  edit-page draft] → checked by task 1.1: both typed input and a hidden draft survive (D2).
- [The panel mentions analytics before any tool exists] → user decision; the change that adds a tool raises the version
  and names the vendor.

## Migration Plan

No data migration. Rollback is a revert; a leftover cookie is ignored. Before deploy the owner adds the cookie section
to the privacy policy in Contentful.

## Scaffold map

Paths are under `src/features/cookie-consent/`. The privacy link uses `PRIVACY_PATH` from `shared/config/constants`.

| File | Responsibility | Exports |
| --- | --- | --- |
| index.ts | Public API | CookieConsent, CookieSettingsButton |
| model/cookie-consent.constants.ts | Cookie name, version, lifetime, panel id, choices | CONSENT_COOKIE_NAME, CONSENT_VERSION, CONSENT_MAX_AGE_SECONDS, CONSENT_PANEL_ID, CONSENT_CHOICE |
| model/cookie-consent-messages.ts | User-facing texts | COOKIE_CONSENT_COPY |
| model/consent-record.ts | Record schema, types, parse and build | ConsentRecord, ConsentChoice, CookieConsentActionResult, parseConsentRecord, buildConsentRecord |
| dal/consent-cookie.ts | Server-only access to the cookie | readConsent, writeConsent, removeConsent |
| actions/action-client.ts | The feature's action client | cookieConsentActionClient |
| actions/cookie-consent.actions.ts | Save and reset Server Actions | saveConsentAction, resetConsentAction |
| components/CookieConsent/CookieConsent.tsx | Wrapper owning the Suspense boundary | CookieConsent |
| components/CookieConsent/CookieConsentContent.tsx | Panel only without a valid answer | CookieConsentContent |
| components/CookieConsentPanel/CookieConsentPanel.tsx | The bottom panel (client) | CookieConsentPanel |
| components/CookieSettingsButton/CookieSettingsButton.tsx | Footer button (client) | CookieSettingsButton |
| components/CookieSettingsButton/CookieSettingsButton.types.ts | Button props | CookieSettingsButtonProps |
