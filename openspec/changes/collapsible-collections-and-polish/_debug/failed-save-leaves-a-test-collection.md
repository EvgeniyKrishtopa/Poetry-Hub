# A scenario that fails while saving a collection's poems leaves the collection behind

- Change: `collapsible-collections-and-polish`
- Called from: `code-review` (CR-01, CONFIRMED)
- First seen: 2027-01-02
- Limit in force: `maxFixAttempts: 2`

## Failure

`createCollectionWith` in `support/own-works.ts` creates a collection, then chooses its poems, and returns only after
both. When the second step fails, the scenario has no id to delete by, so the collection stays with the test author and
counts toward the 50 per 30 days.

## Reproduce

In `author-drops-poem-on-closed-collection` and `author-orders-poems-on-collection-page` abort the POST request to
`/account/poems/collections/<id>/poems` with `page.route`, run both, and look at the local `collections` table: each run
leaves one row per scenario. Twice in a row.

## Attempt 1 — 2027-01-02

- Isolated to: the helper, which hides two steps behind one answer.
- Hypothesis: the scenario learns the id too late.
- Expected effect: with the two steps apart, the scenario holds the id before it chooses the poems. Both copies still
  fail at the aborted save, and no row is left.
- What actually happened: both copies fail at the aborted save, as before, and the number of collections stays the same.
  Twice in a row. The unchanged scenarios pass three times each.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: skipped, because the defect is in the clean-up of a recorded scenario, not in the app.
