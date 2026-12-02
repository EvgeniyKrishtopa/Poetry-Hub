# Tests did not notice the tracker starting without its scrubbing options

- Change: `pre-deploy-security-hardening`
- Called from: `code-review`
- First seen: 2026-11-30
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: the start tests in `src/tests/instrumentation.test.ts` checked only the integrations, so dropping `...options`
from either `init` call (no `beforeSend`, no `dataCollection`) left them green.

## Reproduce

Remove `...options` from `start-server-tracker.ts` and `instrumentation-client.ts`, run
`npx vitest run src/tests/instrumentation.test.ts`: 5 of 5 passed, twice.

## Attempt 1 — 2026-11-30

- Isolated to: `src/tests/instrumentation.test.ts`
- Hypothesis: the tests read `init`'s argument only for `integrations`.
- Expected effect: with `...options` removed, both start tests fail; restored, they pass.
- What actually happened: 2 failed, 3 passed with the options removed; 5 passed restored.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression guard (FR-12's criterion exists; a test now pins it, the spec is not touched)
