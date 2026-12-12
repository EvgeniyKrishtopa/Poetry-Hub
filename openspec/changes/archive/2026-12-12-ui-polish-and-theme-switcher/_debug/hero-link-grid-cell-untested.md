# Visible hero button's grid cell is not asserted

- Change: `ui-polish-and-theme-switcher`
- Called from: `code-review`
- First seen: 2026-12-11
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08: the link could leave the sizers' cell, shifting the hero, with every test green.

## Reproduce

Remove the link's CELL_CLASS: 11 of 11 tests pass.

## Attempt 1 — 2026-12-11

- Isolated to: HeroAuthorAction.test.tsx, expectOnlyLink
- Hypothesis: only the hidden sizers are checked for the cell classes.
- Expected effect: with the same mutation the link tests fail.
- What actually happened: With the mutation 5 of 11 tests fail; restored, 11 pass.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: skipped, because only tests were wrong or incomplete; the production behaviour already met FR-1 and NFR-3.
