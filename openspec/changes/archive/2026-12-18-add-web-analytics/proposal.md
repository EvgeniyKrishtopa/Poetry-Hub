# Proposal

## Why

The owner cannot see how many people visit the site, from where, or which pages they open. Google sign-in does not
provide this: Google Cloud Console reports API and sign-in traffic only, and never sees guests. Basic, free traffic
analytics is needed before the first deploy, so numbers exist from day one.

## What Changes

- Connect Vercel Web Analytics (free on the Hobby plan) for guests and signed-in readers.
- Page views are reported without the query string or fragment of the address.
- Guests and readers are counted: the tool sets no cookie and asks nothing. The admin is never counted while signed in
  (owner's decision, 2026-12-18).
- **BREAKING**: remove the cookie panel and the footer's «Настройки cookie». No analytics cookie will exist, so
  both answers would do the same thing (owner's decision, 2026-12-18; an engineering reading, not legal advice).
  There are no real users yet, so no stored answer needs migrating.
- New ADR 0035 supersedes ADR 0033 (the consent cookie).
- The proxy no longer runs on the platform's `/_vercel/…` paths, so a page view does not refresh the session.
- Deploy checklists: enable Web Analytics, rewrite the cookie section of the privacy policy, check the data.
- Record all of it in `docs/` and the README.

Out of scope: custom events, feature or funnel metrics, Google Analytics, Speed Insights, UTM campaigns, an
in-app statistics screen, excluding the admin's visits while signed out.

## Requirements

Full text and Given/When/Then criteria are in `specs/`.

| ID | Capability | Requirement |
| --- | --- | --- |
| FR-1 | `web-analytics` | Page views are counted for guests and readers, without asking permission |
| FR-2 | `web-analytics` | The reported page address has no query or fragment |
| FR-3 | `web-analytics` | The signed-in admin and `/admin` pages are not counted |
| NFR-1 | `web-analytics` | Analytics stores nothing in the browser |
| NFR-2 | `web-analytics` | Pages stay prerendered and the build needs no environment variables |

## Capabilities

### New Capabilities

- `web-analytics`: what the site reports about visits, to whom it applies, and what never leaves the browser.

### Modified Capabilities

- `cookie-consent`: removed, every requirement.
- `site-footer`: three navigation items instead of four.
- `interaction-styling`, `layout-consistency`: drop the rules and examples about the panel.
- `security-headers`: the proxy also skips `/_vercel/…`.

## Impact

- New dependency `@vercel/analytics`; new feature `src/features/analytics/`; a not-admin gate in `src/features/admin/`.
- Deleted: `src/features/cookie-consent/` with its tests and browser scenarios; edits in `src/app/layout.tsx`, the
  site footer, `src/proxy.ts`, and styles and tests that mention the panel.
- No database, migration, API, or environment variable change. No new screen or design: elements are only removed,
  so no Claude Design brief is needed.
- Docs: README, `docs/` (environment, pre-deploy checklist, architecture, business features, design system, state
  management, security post-deploy) and the two ADRs.
- Data appears only on a Vercel deployment. Hobby limits: 50,000 events a month, 1 month of history, and
  collection pauses when the quota is spent.
