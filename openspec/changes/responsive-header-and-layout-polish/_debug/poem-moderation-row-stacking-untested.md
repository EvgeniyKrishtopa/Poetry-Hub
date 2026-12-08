# Stacking of the poem page's moderation row is untested

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-07 CONFIRMED: no test fails when `STACKED_ROW_CLASS` is removed from the poem route's moderation row (layout-consistency FR-6).

## Reproduce

Remove the styling from the source file and run its tests: all stay green.

## Attempt 1 — 2026-12-08

- Isolated to: `src/app/tests/admin-delete-routes.test.tsx`, which checked only the row's children.
- Hypothesis: no test renders or inspects this element.
- Expected effect: the new test passes, and fails once the styling is removed.
- What actually happened: it passes; with the styling removed it fails.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression
