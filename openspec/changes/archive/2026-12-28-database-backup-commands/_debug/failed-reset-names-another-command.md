# Failures name no command, or another one, to see why

- Change: `database-backup-commands`
- Called from: `code-review` (CR-01, CONFIRMED; group 2, commit 8b9c5ac1; the owner chose to fix everything)
- First seen: 2026-12-28
- Limit in force: `maxFixAttempts: 2`

## Failure

NFR-1 asks an error to name the command to run by hand to see more. After a failed reset the output names `npx supabase db reset`, which is another command; a failed upload, removal or picture list names none.

## Reproduce

`runRestore` with a failing `db reset`: the output has no `--no-seed --version`, though that is what was started. Twice in a row.

## Attempt 1 — 2026-12-28

- Isolated to: `restoreLocally` in `scripts/database/restore.mjs`, `restorePictures` in `scripts/database/pictures.mjs`.
- Hypothesis: the text is written next to the message by hand and not taken from the command that was started.
- Expected effect: the two local commands answer with their own text for the owner's run, and a picture failure names `storage ls` for its bucket, as `db:backup` does.
- What actually happened: the output names `npx supabase db reset --no-seed --version <last migration>`; a failed upload, removal or picture list names `storage ls` for its bucket.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression against `NFR-1`; the tests compare the whole output of each failure
