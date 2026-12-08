# The footer with large text on a wide screen is not tested

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-06 CONFIRMED: the test plan names 840 and 1440 px at 32 px text; only 840 px is tested.

## Reproduce

Reading the tests: one large-text width.

## Attempt 1 — 2026-12-08

- Isolated to: `tests/web-qa-scenarios/site-footer-columns.spec.ts`
- Hypothesis: the second width of the plan's row was left out.
- Expected effect: the scenario fails at 1440 px if wrapping stops below 1440 px at 32 px text.
- What actually happened: with the layout broken that way the scenario fails; restored, all 9 tests pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression
