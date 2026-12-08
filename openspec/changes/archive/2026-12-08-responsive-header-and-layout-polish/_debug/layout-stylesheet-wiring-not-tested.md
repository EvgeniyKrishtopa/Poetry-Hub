# No test ties the layout stylesheets to the markup

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08 CONFIRMED: the stylesheet tests do not see whether a component uses the classes.

## Reproduce

Reading the tests: no assertion fails when the behaviour above is removed.

## Attempt 1 — 2026-12-08

- Isolated to: the footer, settings button and panel component tests
- Hypothesis: the assertions were not fully carried over when the layout moved to CSS Modules.
- Expected effect: a component test fails if a className from a layout stylesheet is removed.
- What actually happened: with that behaviour broken the unit tests fail; restored, all checks pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression
