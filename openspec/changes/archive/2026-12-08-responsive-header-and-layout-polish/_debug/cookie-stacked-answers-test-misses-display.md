# The stacked cookie answer test passes with the grid removed

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-05
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: `CookieConsentPanel.styles.test.ts` never asserts `display: grid` on `.buttons`.

## Reproduce

Delete `display: grid` from `.buttons` in `CookieConsentPanel.module.css` and run the test: it stays green.

## Attempt 1 — 2026-12-05

- Isolated to: the stacked-layout case of the test.
- Hypothesis: it checks only properties that have no effect without the grid.
- Expected effect: the same broken stylesheet fails the test; the real one passes.
- What actually happened: failed on the broken stylesheet, passed on the restored one.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression (layout-consistency FR-5, now pinned)
