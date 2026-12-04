# Proposal

## Why

The site asks nothing about cookies. Today it writes only the sign-in cookies, but Google Analytics and
user-activity metrics are planned, and those need the visitor's permission before they run. This change adds the
consent interface and a place to keep the answer, so analytics can later be switched on only for visitors who
allowed it.

## Requirements

Full text and Given/When/Then scenarios are in the spec deltas.

| ID | Requirement |
| --- | --- |
| cookie-consent FR-1 | A non-blocking panel until the visitor answers |
| cookie-consent FR-2 | Saving the answer, and where focus goes after it |
| cookie-consent FR-3 | What counts as a valid answer |
| cookie-consent FR-4 | Changing the answer from the footer |
| cookie-consent FR-5 | A failed save or reset |
| cookie-consent NFR-1 | The consent cookie's attributes and content |
| cookie-consent NFR-2 | No analytics before permission |
| cookie-consent NFR-3 | Pages stay prerendered |
| site-footer FR-3 | Footer links and buttons (modified) |

## What Changes

- A cookie consent panel, kept at the bottom of the viewport, shown to every visitor who has not answered. It does
  not block the page.
- Two equally prominent answers: «Принять все» (necessary and analytics) and «Только необходимые».
- The answer is kept in a first-party cookie for 180 days, with a consent version. Nothing is stored in the database.
- A «Настройки cookie» button in the footer withdraws the stored answer and shows the panel again.
- Below 600 px the footer's navigation items stand one per line (approved mockup, 2026-12-04).
- The panel describes analytics cookies as a real category (user decision, 2026-12-04): the visitor is not told that
  no analytics tool is connected yet.

### Out of scope

- Google Analytics, any metrics script, and any gating code for them. The change that adds them reads the answer,
  raises the consent version, and names the vendor in the privacy policy.
- Per-category toggles: with one optional category the two buttons cover it.
- A server-side log of consents, or tying an answer to an account.
- The privacy policy text itself: it is edited in Contentful by the owner.
- Region detection: every visitor gets the same panel.

## Capabilities

### New Capabilities

- `cookie-consent`: asking a visitor for permission to use cookies, remembering the answer, and letting the visitor
  change it.

### Modified Capabilities

- `site-footer`: the footer navigation gains the «Настройки cookie» button (site-footer FR-3).

## Impact

- New feature `src/features/cookie-consent/`; `src/app/layout.tsx` renders its panel; `src/features/site-footer`
  renders its footer button.
- A new cookie, `cookie_consent`. No new dependency, environment variable, table, or migration.
- Every page gains a second request-time part (besides the header's session part). Pages stay partially prerendered.
- Manual for the owner: add a cookie section to the privacy policy in Contentful before deploy.
- Basis: GDPR art. 4(11) and 7, ePrivacy directive art. 5(3), taken as the strictest common set. This is an
  engineering reading, not legal advice.

## Mockups

Claude Design, approved by the owner on 2026-12-04 (link shared: https://claude.ai/artifact/GCN2BZQF5eG454fA1PZG8z#play-b79e57b67a35).

| Screen | Artboard |
| --- | --- |
| Panel: idle, saving, failed | https://claude.ai/artifact/GCN2BZQF5eG454fA1PZG8z#artboard-CookiePanel |
| Panel: keyboard focus on the panel and its buttons | https://claude.ai/artifact/GCN2BZQF5eG454fA1PZG8z#artboard-CookiePanel2 |
| Panel: focus on the privacy link; end of page | https://claude.ai/artifact/GCN2BZQF5eG454fA1PZG8z#artboard-CookiePanel3 |
| Footer «Настройки cookie»: idle, focus, running, failed | https://claude.ai/artifact/GCN2BZQF5eG454fA1PZG8z#artboard-CookieFooter |
