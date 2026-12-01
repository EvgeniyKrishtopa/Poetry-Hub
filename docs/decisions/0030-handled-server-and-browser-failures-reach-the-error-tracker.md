# 0030. Handled failures reach the error tracker

## Status

Accepted (owner, 2026-11-30; delivery and repeats 2026-12-01). Amends 0029: handled failures are sent too, not only
unexpected throws.

## Context

Most failures are caught and answered as values, so a reader sees a message instead of an error screen. After ADR 0029
they reached only a log line, and nobody reads the logs of a quiet site.

## Decision

- The server sends every unexpected handled failure, service outages included, through `reportServerFailure(line)`:
  one event whose message is the logged line, under the name `HandledFailure`. The caught value is not passed on.
  Expected outcomes stay log lines (the list is FR-19 of `pre-deploy-security-hardening`).
- Which Supabase failure kinds are sent is one exhaustive record beside `classifySupabaseError`.
- The proxy sends nothing: its session check runs on every request and repeats a page's own.
- What a stranger can trigger at will is not sent: what the Google callback address says, and rejected board or form
  input from a caller who is not signed in.
- The server drops the SDK's `Dedupe` integration, so a failure that repeats is sent each time.
- The browser sends a rejected Server Action call only when it reports itself online.
- Delivery inside a cache scope or during a build is best effort. The probe saw `after()` work inside `"use cache"`;
  where it throws, the SDK's own send is all there is.

## Alternatives Considered

- One wrapper over every data read: a second error policy beside each feature's own.
- Sending the caught value: a database error is a plain object, and its message can quote row values.
- Only bugs and broken settings, not outages: the owner wants to hear about outages.
- Keeping `Dedupe`: fewer events, but a continuing outage would look finished.
- Reporting the proxy's session check: an event for every request, prefetches included.

## Consequences

- A long outage spends the tracker's monthly quota: one event per failing read run and per page render's session check.
  A read that fails slowly (the Supabase client retries a 503 for about 7 s) is stale before it is cached, so then it
  is one event per request. Sentry's spike protection is the cap.
- A new `console.error` for an unexpected failure would bypass the tracker; `docs/code-style.md` holds the rule.
