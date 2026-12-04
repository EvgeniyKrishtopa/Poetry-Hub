# No test rejects an answer of an older consent version

- Change: `add-cookie-consent`
- Called from: `code-review`
- First seen: 2026-12-04
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: the only other-version case in `consent-record.test.ts` is a newer version. An implementation that accepts
stale answers would pass every test.

## Reproduce

Change the version check in `parseConsentRecord` from `===` to `<=` and run
`npx vitest run src/features/cookie-consent/tests/model`: all 19 tests pass (twice in a row).

## Attempt 1 — 2026-12-04

- Isolated to: the `it.each` table of invalid records in `consent-record.test.ts`
- Hypothesis: the table has no record with a version below the current one.
- Expected effect: with the `<=` variant exactly the new "older version" case fails; with `===` restored all pass.
- What actually happened: with `<=`, 1 failed ("treats an older version as no answer") and 19 passed; with `===`
  restored, all 20 passed.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression (cookie-consent FR-3 "Older version" already states it; the new test pins it, the spec is
  unchanged)
