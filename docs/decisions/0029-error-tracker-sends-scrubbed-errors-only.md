# 0029. The error tracker receives scrubbed errors only

## Status

Accepted (owner, 2026-11-30). The choice of Sentry is also the owner's (2026-11-27). Amended by 0030 (handled
failures are sent too).

## Context

The app needs to hear about unexpected errors after the first deploy. An error report can carry reader data: a URL with
a token (`/auth/confirm`), cookies, form input quoted in an exception message. Sentry's SDK 11 collects cookies,
headers, bodies and the user unless told otherwise, and replaced the `sendDefaultPii` switch with `dataCollection`.

## Decision

- Errors only: no traces, no session replay, no release-health sessions, no client reports.
- Every collection category is switched off, and `beforeSend` rebuilds each event from an allow list: the error's name,
  stack and masked message, the page address without query or fragment, the method, and the runtime, OS and browser.
  Breadcrumbs, tags and extra data are not copied.
- The message is masked before it is sent: email addresses, query and fragment parameters, long identifiers and
  tokens, IP addresses, text in double quotes or «», and Cyrillic text (on this site, reader content) become
  placeholders, and it is cut to 500 characters.
- `NEXT_PUBLIC_SENTRY_DSN` turns it on; without it nothing starts.
- No `withSentryConfig` in `next.config.ts` and no setup wizard.

## Alternatives Considered

- No message at all (the first version of this decision): nothing can leak through it, but the owner found reports too
  poor to act on.
- The message as thrown: the most useful, and it would send whatever a library or the database quotes in it.
- A deny list that deletes known event fields: a field a later SDK version adds would be sent until someone noticed.
- The wizard's defaults: tracing on for every request and no scrubbing.
- `withSentryConfig` with source map upload: readable browser stack traces, at the cost of a secret token in the build
  and a wrapper around the Next config. Can be added later.
- A log drain instead of a tracker: rejected by the owner.

## Consequences

- Masking is by pattern, so it can miss: a name, a short password or Latin-script text typed by a reader can still
  reach Sentry inside a message.
- Some useful detail is masked too, such as a long file name or a quoted value.
- Browser stack traces are minified.
- An SDK upgrade can add an integration that sends something other than an error event; check the envelope types after
  a major upgrade.
