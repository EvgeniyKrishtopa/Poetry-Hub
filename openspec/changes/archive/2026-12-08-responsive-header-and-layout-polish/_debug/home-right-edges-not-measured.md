# The home page's right edges are not measured

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-05
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-06 CONFIRMED: the header's and the footer's last items were not checked against the column's right edge.

## Reproduce

Reading the tests: no assertion fails when the behaviour above is removed.

## Attempt 1 — 2026-12-05

- Isolated to: `tests/web-qa-scenarios/page-column.spec.ts`
- Hypothesis: the group's tests pinned the shared column and its left edge, not this behaviour.
- Expected effect: a test fails if the behaviour is removed.
- What actually happened: the new assertions pass on the current code; typecheck, lint, 5097 tests, build and knip pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression
