# A refused account row leaves a real address in the local database's log

- Change: `database-backup-commands`
- Called from: `code-review` (deep review DR-03, PLAUSIBLE there, confirmed by a probe; group 2, commit 8b9c5ac1; the owner chose to fix everything)
- First seen: 2026-12-28
- Limit in force: `maxFixAttempts: 2`

## Failure

When the local database refuses an account row, its own log (`docker logs` of the container) quotes the address, although the terminal shows only a code.

## Reproduce

The local load script run on the local stack with one account row given twice under two ids: the database refuses it, everything is rolled back, and `docker logs` holds the row's address. Twice in a row.

## Attempt 1 — 2026-12-28

- Isolated to: `scripts/database/load-script.mjs`, the local target.
- Hypothesis: the rows reach the database as they are in the backup, and `update` replaces the addresses only afterwards. `VERBOSITY=sqlstate` shortens what psql prints, not what the server logs.
- Expected effect: the rows are rewritten before psql gets them: only named columns are kept, the address and the profile data are made up. The same probe finds no address of the backup in the log, and a column that Supabase adds later is not loaded at all (DR-03, second finding).
- What actually happened: the reproduction's rows are no longer refused, because their made-up addresses differ. That run therefore committed to the local database, which was then loaded again from the copy made before the work. Two other refusals (an id given twice, a value of a wrong type) left the line number, the id and the value in the log, and no address.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 3 no criterion covered the server's log or an unknown column. Two scenarios added.
- Criterion touched: `NFR-4`
