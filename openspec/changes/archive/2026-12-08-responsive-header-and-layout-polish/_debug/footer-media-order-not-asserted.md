# The footer's two-column and one-row order is not asserted

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08 CONFIRMED: moving the 26.25em block last would keep the wide footer in two columns with every Vitest test green.

## Reproduce

Reading the tests: no assertion fails when the behaviour above is removed.

## Attempt 1 — 2026-12-08

- Isolated to: `SiteFooter.styles.test.ts`
- Hypothesis: the assertions were not fully carried over when the layout moved to CSS Modules.
- Expected effect: the test fails if the 26.25em block follows the 56.25em one.
- What actually happened: with that behaviour broken the unit tests fail; restored, all checks pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression
