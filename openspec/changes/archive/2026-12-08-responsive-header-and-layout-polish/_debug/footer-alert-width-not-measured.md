# The footer alert's width is not measured in a browser

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-06 CONFIRMED: no scenario checks that a failed save's alert is as wide as the two footer columns.

## Reproduce

Reading the tests: no scenario triggers a failed reset; only class names are asserted.

## Attempt 1 — 2026-12-08

- Isolated to: `tests/web-qa-scenarios/site-footer-columns.spec.ts`
- Hypothesis: the scenario measured the four items only.
- Expected effect: the scenario fails if the alert item loses `w-0 min-w-full`.
- What actually happened: it still passed with the classes removed.
- Verdict: still failing

## Attempt 2 — 2026-12-08

- Isolated to: the same scenario.
- Hypothesis: without the classes the alert widens the columns themselves (348 to 547 px), so comparing the
  alert with the columns after it appeared always matches.
- Expected effect: comparing the second column's edge before and after the failure fails with the classes removed.
- What actually happened: with the classes removed the scenario fails; restored, all 9 tests pass.
- Verdict: matched

## Outcome

- Fixed on attempt 2 of 2
- Spec case: 1 regression
