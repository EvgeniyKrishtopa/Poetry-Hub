# The cookie row layout test passes with the answers still stacked

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-05
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: `CookieConsentPanel.styles.test.ts` never asserts `display: flex` in the 47.5em block.

## Reproduce

Delete `display: flex` from `.buttons` inside the 47.5em media query and run the test: it stays green.

## Attempt 1 — 2026-12-05

- Isolated to: the row-layout case of the test.
- Hypothesis: without `display: flex` the one-column grid stays in force, which the test never looks at.
- Expected effect: the same broken stylesheet fails the test; the real one passes.
- What actually happened: failed on the broken stylesheet, passed on the restored one.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression (layout-consistency FR-5, now pinned)
