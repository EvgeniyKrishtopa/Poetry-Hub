# A grown title or name flickers when the pointer rests at its left edge

- Change: `ui-polish-and-theme-switcher`
- Called from: `code-review`
- First seen: 2026-12-11
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-01 (CONFIRMED): the hovered link is the element that moves 6 px right, so a pointer in its leftmost 6 px
loses the hover, the link slides back and the hover starts again.

## Reproduce

Production build, `/authors`, 1280 px: rest the pointer 2 px or 4 px inside the left edge of the first name and
sample the link's x every 90 ms. It swings between about 0 and 5.5 px for as long as the pointer stays.

## Attempt 1 — 2026-12-11

- Isolated to: `.name:hover` in `AuthorListContent.module.css` and `.title:hover` in `HomeLatestWorks.module.css`
- Hypothesis: the hit area moves away with the transform and leaves the pointer outside it.
- Expected effect: with a 6 px invisible strip left of the link while it is hovered, the same samples settle at
  6 px and stay there.
- What actually happened: same samples at 2 px and 4 px read 6 px on every sample after the 0.2 s ease.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 3 no criterion covered
- Criterion touched: `FR-2` (FR-3 follows it by reference)
