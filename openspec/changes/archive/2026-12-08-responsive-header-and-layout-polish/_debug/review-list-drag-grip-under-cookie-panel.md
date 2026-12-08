# The review-list scenario cannot drag a row: its grip is under the cookie panel

- Change: `responsive-header-and-layout-polish`
- Called from: `web-qa`
- First seen: 2026-12-05 (noted in `PROGRESS.md` as a known failure); debugged 2026-12-08
- Limit in force: `maxFixAttempts: 2`

## Failure

`tests/web-qa-scenarios/admin-adds-user-to-review-list.spec.ts` fails in `dragOnto`: the caption
«Отпустите, чтобы добавить» never appears after the drag of author3's grip onto the review-list link.

## Reproduce

`npx playwright test admin-adds-user-to-review-list --project=chromium`, with no case for author2 or author3 in the
review list. A failed run leaves author2 there, and the next run then fails earlier, on the «added» notice: remove
that case on `/admin/violations` first.

## Attempt 1 — 2026-12-08

- Isolated to: the scenario's precondition at 1280 × 1000. With the «already on the list» notice shown, author3's
  grip sits at 819–851 px and the unanswered cookie panel starts at 787 px (213 px high). The element under the
  grip's centre is inside `#cookie-consent-panel`. Dragging with the grip uncovered lights the target up.
- Hypothesis: the app works; the pointer goes down on the sticky cookie panel, not on the grip. The panel is one
  column since this change (layout-consistency FR-10), so it is taller, and local users added to the list push
  author3 further down.
- Expected effect: with the cookie question answered before the scenario's steps, the grip is uncovered and the whole
  scenario passes, drop included, leaving no case behind.
- What actually happened: `npx playwright test admin-adds-user-to-review-list --repeat-each=3 --workers=1` passed 3 of 3, drop included.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2, in the scenario only; no application code changed.
- Spec case: skipped, because the defect was in the scenario's own precondition, not in the application.
