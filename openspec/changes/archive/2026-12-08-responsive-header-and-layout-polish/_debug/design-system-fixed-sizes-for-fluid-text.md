# The design document gave fixed sizes for text that is now fluid

- Change: `responsive-header-and-layout-polish`
- Called from: `code-review`
- First seen: 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-01: rows of `docs/design-system.md` (`WorkCard`, `AuthorCard`, the home latest and about sections,
`PoemTitleList`, `AdminUserRow`) said «18/28», «18 px» or «24/32» where the code uses `text-lg` or `text-2xl`.

## Reproduce

`grep -n "18/28\|18 px\|24/32" docs/design-system.md`.

## Attempt 1 — 2026-12-08

- Isolated to: the primitives table; the rows were not revisited when the two text steps became fluid.
- Hypothesis: naming the utility keeps the row true at every width.
- Expected effect: the search finds only the poem stanzas, whose sizes are fixed in `MarkdownText.module.css`.
- What actually happened: the search finds only the poem stanzas.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2.
- Spec case: skipped, because the defect was in a document, not in the application.
