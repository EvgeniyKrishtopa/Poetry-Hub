# Design

## Context

See proposal.md. The app is deployed on Vercel (ADR 0017). The CSP has no `script-src` (ADR 0023), so it does not
limit the analytics script. The cookie panel (ADR 0033) only gates analytics that does not exist yet; nothing reads
its answer. The first deploy has not happened, so no visitor has one.

## Goals / Non-Goals

**Goals:** page views with the dashboard's built-in breakdowns, with the least code and no private data in addresses.

**Non-Goals:** a provider-neutral analytics abstraction, custom events, a consent mechanism.

## Decisions

1. **Vercel Web Analytics, not Google Analytics 4.** Free, cookieless, one component. GA4 keeps longer history but
   needs cookies, consent gating (so it counts only those who accept), a key, and console setup. Google Cloud Console
   has no site analytics. Self-hosted tools (Umami, Plausible CE) need a server to run.
2. **New feature `src/features/analytics/`**, public API `SiteAnalytics`:
   - `model/`: a pure function that turns an event into the same event with origin and path only, or `null`.
   - `components/SiteAnalytics/`: a client component rendering the package's Next.js `Analytics` with that function
     as `beforeSend`. A client component is required because a Server Component cannot pass a function prop.
   - `src/app/layout.tsx` renders `<SiteAnalytics />` once. The feature imports nothing from other features.
3. **Drop the whole query and fragment**, not a list of secret names: a new parameter cannot leak by being forgotten.
   Nothing in the dashboard on Hobby needs them (UTM reports are not included).
4. **No environment gate.** The package picks its mode itself: development logs to the console and reports nothing.
5. **Remove the consent panel instead of rewording it.** Only necessary cookies remain, which need no permission; the
   theme choice in `localStorage` is a preference the visitor sets. A notice with one button was the alternative: UI
   and code that ask nothing. A later cookie-based tool restores the panel from git history under a new decision.
6. **ADR 0035 supersedes ADR 0033**: vendor, no consent, panel removed.
7. **Skip `/_vercel/` in the proxy matcher**, so a page view never runs the session refresh. The component names the
   page-view and event addresses under `/_vercel/insights/` itself (owner's decision, 2026-12-18): from version 2 the
   platform otherwise passes a random path per build, which a static matcher cannot list. The script address stays the
   package's: it has a dot, so the proxy skips it, and setting it would replace the debug script of development. Ad
   blockers can block the fixed addresses more easily; accepted.
8. **The admin is left out on the server.** `features/admin` exports a gate beside `AdminOnly` that renders its
   children to a guest and to a signed-in non-admin, and nothing to an admin (second factor or not) or when the
   check is unavailable; own Suspense boundary, empty fallback. The layout wraps `<SiteAnalytics />` in it, so
   analytics imports nothing from admin. The redaction function also drops `/admin` paths. A client-side flag was
   rejected: the browser cannot know the role.
9. **Order**: analytics first (group 1), panel removal second (group 2), docs and final checks last (group 3).

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as SiteAnalytics
  participant V as Vercel
  B->>V: load the analytics script (same origin)
  Note over A: rendered only when the server says the visitor is not the admin
  B->>A: page opened or navigated
  A->>A: beforeSend: keep origin + path
  alt address readable
    A->>V: page view
    V->>V: add country and device from the request
  else
    A-->>B: drop the event
  end
  opt script blocked or missing, or the report rejected
    B-->>B: nothing is counted, the page works, nothing goes to the error tracker
  end
```

## Risks / Trade-offs

- [`next start` outside Vercel requests a script that does not exist] → one harmless 404 in local production runs.
- [A future tool that needs cookies would arrive with no consent mechanism] → ADR 0035 says it must restore one.
- [1 month of history, 50,000 events a month, then a pause] → accepted for now; moving to another tool is one
  component.
- [The admin browsing signed out is counted as a guest] → accepted; nothing identifies them.
- [The script stays loaded after a guest signs in as admin and may report on its own] → the group 1 check runs `npm run dev`, where the
  package logs each page view to the console: see a guest's view logged first, then sign in as admin and see none
  (repeated on the deployment, group 3); a `beforeSend` that reads the gate's state is the fallback.
- [A tab loaded as a guest does not learn of an admin sign-in in another tab: shared layouts are not rendered again
  on client navigation] → accepted by the owner (2026-12-18), reproduced on `npm run dev`. Only that tab, only until a
  reload, only the admin's own views. The `beforeSend` fallback above would not help: the tab's gate state is as old
  as the tab.
- [Ad blockers hide some visitors] → accepted.
- [Cookieless counting without consent is not legal advice] → name Vercel in the privacy policy before deploy.

## Migration Plan

No data or config migration; a leftover `cookie_consent` cookie is ignored. Before or after the deploy, the owner enables Web Analytics in the Vercel project; a
deploy after enabling is needed for collection to start. Rollback: revert the change, or disable it in Vercel.

## Scaffold map

| File | Responsibility | Exports |
| --- | --- | --- |
| `src/features/analytics/index.ts` | public API of the feature | `SiteAnalytics` |
| `src/features/analytics/components/SiteAnalytics/SiteAnalytics.tsx` | client component rendering the page-view counter | `SiteAnalytics` |
| `src/features/analytics/model/redact-analytics-event.ts` | cuts a report's address down, or drops the report | `redactAnalyticsEvent` |
| `src/features/analytics/model/analytics.types.ts` | the report shape the redaction needs | `AnalyticsEvent` |
| `src/features/admin/components/NotAdminOnly/NotAdminOnly.tsx` | the not-admin gate with its own boundary | `NotAdminOnly` |
| `src/features/admin/components/NotAdminOnly/NotAdminOnlyContent.tsx` | reads the session and the admin check | `NotAdminOnlyContent` |
| `src/features/admin/components/NotAdminOnly/NotAdminOnly.types.ts` | the gate's props | `NotAdminOnlyProps` |
| `src/features/admin/index.ts` | gains the gate's export | `NotAdminOnly` |
