# Anyone can make the app send tracker events

- Change: `pre-deploy-security-hardening`
- Called from: `code-review`
- First seen: 2026-12-01
- Limit in force: `maxFixAttempts: 2`

## Failure

DR-04: a GET to `/auth/callback` with no or forged parameters, and bad ids posted to the move or collection-poems
actions with no session, each send one event, with no limit.

## Reproduce

`npx vitest run reported-input reported-link-failures`: the cases for a signed-out caller and for the callback address
fail twice in a row.

## Attempt 1 — 2026-12-01

- Isolated to: `finish-google-sign-in.ts` (`refuse` sends every reason but a cancel), `run-move.ts` and
  `save-collection-poems.actions.ts` (the input is reported before the session is read).
- Hypothesis: what the caller controls is treated as the server's own failure.
- Expected effect: those cases only log; a signed-in caller's rejected input and an exchange outage still send once;
  the actions answer as before.
- What actually happened: the same cases pass; a signed-in caller's input and an exchange outage still send once.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 2 ambiguous criterion (the owner narrowed which input and which Google failures are sent)
- Criterion touched: `FR-19`
