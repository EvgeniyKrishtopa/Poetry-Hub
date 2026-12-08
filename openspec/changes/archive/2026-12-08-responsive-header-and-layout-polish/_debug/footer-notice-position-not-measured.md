# The footer notice's position is not measured

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-06 CONFIRMED: the notice above the columns at 420 px and at their left at 600 px is not asserted.

## Reproduce

Reading the tests: the two-column loop never reads the notice's box.

## Attempt 1 — 2026-12-08

- Isolated to: `tests/web-qa-scenarios/site-footer-columns.spec.ts`
- Hypothesis: the scenario measured the four items only.
- Expected effect: the scenario fails if the footer stays a column at 600 px.
- What actually happened: with the layout broken that way the scenario fails; restored, all 9 tests pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression
