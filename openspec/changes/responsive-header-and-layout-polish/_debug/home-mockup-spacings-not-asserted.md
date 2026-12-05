# Two spacings taken from the mockup are not asserted

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-05
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-07 CONFIRMED: the gap under the about and latest headings and the closing invitation's padding had no test.

## Reproduce

Reading the tests: no assertion fails when the behaviour above is removed.

## Attempt 1 — 2026-12-05

- Isolated to: the tests of `HomeAbout`, `HomeLatestWorks` and `HomeJoinCta`
- Hypothesis: the group's tests pinned the shared column and its left edge, not this behaviour.
- Expected effect: a test fails if the behaviour is removed.
- What actually happened: the new assertions pass on the current code; typecheck, lint, 5097 tests, build and knip pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression
