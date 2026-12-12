# Unknown-session test does not check the held place

- Change: `ui-polish-and-theme-switcher`
- Called from: `code-review`
- First seen: 2026-12-11
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-06: returning null for an unknown session would pass every test.

## Reproduce

Replace the unknown-session branch with return null: 11 of 11 tests pass.

## Attempt 1 — 2026-12-11

- Isolated to: HeroAuthorAction.test.tsx, unknown-session test
- Hypothesis: the test asserts only the absence of a link.
- Expected effect: with the same mutation the test fails.
- What actually happened: With the mutation 1 of 11 tests fails; restored, 11 pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: skipped, because only tests were wrong or incomplete; the production behaviour already met FR-1 and NFR-3.
