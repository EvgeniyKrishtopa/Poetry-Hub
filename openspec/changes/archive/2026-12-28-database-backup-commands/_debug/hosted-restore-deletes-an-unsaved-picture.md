# A hosted restore can delete a picture that no backup has

- Change: `database-backup-commands`
- Called from: `code-review` (deep review DR-06, CONFIRMED; not reachable before group 4 connects a hosted target; group 2, commit 8b9c5ac1; the owner chose to fix everything)
- First seen: 2026-12-28
- Limit in force: `maxFixAttempts: 2`

## Failure

A picture uploaded after the fresh backup copied the buckets and before the rows are replaced is removed, though the bucket has its only copy.

## Reproduce

`restorePictures` with the stand-in programs: one listed file, created at 14:57, that no row names and no backup holds; rows replaced at 15:00; `lostPictures: []`. It starts `storage rm … --yes` and answers `{ ok: true, lines: [] }`. Twice in a row.

## Attempt 1 — 2026-12-28

- Isolated to: `planPictures` in `scripts/database/pictures.mjs`.
- Hypothesis: the rule asks whether a file is known to be lost. A file that the fresh backup never saw is on no such list, so it counts as saved.
- Expected effect: the function gets the fresh backup itself and removes a file only when that backup holds it. The file of the reproduction stays, with the note that no backup has it. The time of the transaction is then not needed: a file uploaded later cannot be in the fresh backup either.
- What actually happened: the file of the reproduction stays and is named in a note. On the local Storage, of two files that no row names the one in the safety copy was removed and the other was left.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 2 ambiguous criterion. "Older files" and "a reader then uploads" could be read as older than the transaction. The requirement and the scenario now speak of the fresh backup.
- Criterion touched: `FR-6`
