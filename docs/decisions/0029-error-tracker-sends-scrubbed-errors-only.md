# 0029. The error tracker receives scrubbed errors only

## Status

Proposed (2026-11-30). The choice of Sentry itself is the owner's (2026-11-27).

## Context

The app needs to hear about unexpected errors after the first deploy. An error report can carry reader data: a URL with
a token (`/auth/confirm`), cookies, form input quoted in an exception message. Sentry's SDK 11 collects cookies,
headers, bodies and the user unless told otherwise, and replaced the `sendDefaultPii` switch with `dataCollection`.

## Decision

- Errors only: no traces, no session replay, no release-health sessions, no client reports.
- Every collection category is switched off, and `beforeSend` rebuilds each event from an allow list: the error's name
  and stack, the page address without query or fragment, the method, and the runtime, OS and browser. Messages,
  breadcrumbs, tags and extra data are not copied.
- `NEXT_PUBLIC_SENTRY_DSN` turns it on; without it nothing starts.
- No `withSentryConfig` in `next.config.ts` and no setup wizard.

## Alternatives Considered

- A deny list that deletes known fields: a field a later SDK version adds would be sent until someone noticed.
- The wizard's defaults: tracing on for every request and no scrubbing of messages.
- `withSentryConfig` with source map upload: readable browser stack traces, at the cost of a secret token in the build
  and a wrapper around the Next config. Can be added later.
- A log drain instead of a tracker: rejected by the owner.

## Consequences

- Reports are harder to read: no error message, and browser stacks are minified.
- An SDK upgrade can add an integration that sends something other than an error event; check the envelope types after
  a major upgrade.
