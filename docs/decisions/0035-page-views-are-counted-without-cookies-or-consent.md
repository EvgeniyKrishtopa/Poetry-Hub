# 0035. Page views are counted without cookies or a consent panel

## Status

Accepted (owner, 2026-12-18). Supersedes 0033.

## Context

The owner wants to know how many people visit the site, from where and which pages they open, from the first deploy
(`add-web-analytics`). ADR 0033 had built a consent panel for an analytics tool that was never connected. Nothing here
is legal advice.

## Decision

1. Page views are counted by Vercel Web Analytics (`@vercel/analytics`), which sets no cookie and writes nothing to
   browser storage. Guests and signed-in readers are counted without being asked.
2. The reported address has its query and fragment removed; `/admin` addresses are not reported.
3. The signed-in admin is not counted: the server renders the counter only when it can tell the visitor is not the
   admin.
4. Reports go to `/_vercel/insights/…`, which the proxy skips. The addresses are named in the component, because the
   platform otherwise passes a random path per build.
5. The cookie panel and the footer's «Настройки cookie» are removed. Only necessary cookies remain, which need no
   permission.

A later tool that needs cookies or browser storage for tracking must bring back a consent mechanism, under a new
decision. The removed panel is in git history.

## Consequences

**Positive**

- No consent interface, no request-time read of a consent cookie, one dependency and one component.
- Every guest is counted, not only those who accept.

**Negative**

- The Hobby plan keeps one month of history and stops collecting at 50,000 events a month.
- Ad blockers hide some visitors, more so with fixed report addresses.
- An admin browsing signed out is counted as a guest. A tab loaded as a guest keeps counting until reloaded, even
  after an admin signs in from another tab.

## Alternatives Considered

- Google Analytics 4 — rejected: longer history, but it needs cookies and consent, a key and console setup.
- Self-hosted Umami or Plausible — rejected: a server to run.
- A one-button cookie notice instead of the panel — rejected: interface and code that ask nothing.
- The platform's random report path, with the proxy running on it — rejected: a session refresh on every page view.
