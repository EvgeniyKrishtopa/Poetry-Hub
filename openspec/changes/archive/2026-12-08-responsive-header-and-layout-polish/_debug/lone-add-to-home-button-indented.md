# The add-to-home button is indented when it is alone in the poem's moderation row

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-05
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-01 CONFIRMED: on the admin's own poem page the other moderation controls render nothing, so the borderless
add-to-home button is the only item in its row and its text starts one side padding (16 px) right of the column
edge (layout-consistency FR-6).

## Reproduce

A test in `AddToHomeButton.test.tsx` that requires the poem variant to pull its button out when its wrapper is
first in the row; it fails before the fix.

## Attempt 1 — 2026-12-05

- Isolated to: `AddToHomeButton.tsx`, which gives `edge` to the author variant only.
- Hypothesis: the edge was decided by page kind, but on the poem page it depends on the button's position in the row.
- Expected effect: the poem variant's button gets a -16 px start margin when its wrapper is the row's first child,
  and none when another control precedes it.
- What actually happened: the new test passes; in the running app the class gives -16px when the wrapper is first
  in its row and 0px after another element. Typecheck, lint, 5097 tests, build and knip pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression
