# A wrapped footer label would pass

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-06 CONFIRMED: nothing measures that no label wraps in two columns.

## Reproduce

Reading the tests: only tops, lefts and the row gap are compared.

## Attempt 1 — 2026-12-08

- Isolated to: `tests/web-qa-scenarios/site-footer-columns.spec.ts`
- Hypothesis: the scenario measured positions, not heights.
- Expected effect: the scenario fails if the columns are narrower than their labels.
- What actually happened: with the layout broken that way the scenario fails; restored, all 9 tests pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression
