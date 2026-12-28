# A row of the data file can end its table early and run what follows

- Change: `database-backup-commands`
- Called from: `code-review` (deep review DR-01, PLAUSIBLE there, confirmed by a probe; group 2, commit 8b9c5ac1; the owner chose to fix everything)
- First seen: 2026-12-28
- Limit in force: `maxFixAttempts: 2`

## Failure

psql takes a line of backslash, dot and carriage return for the end of a table when it is the first row, and `parseDump` takes it for a row. What follows is then run by psql. It needs a changed file on the open encrypted disk; a dump never has such a line.

## Reproduce

Such a block piped into psql of the local stack, followed by `\echo REACHED`: psql prints `REACHED`. With another row before it the server refuses the block (22P04).

## Attempt 1 — 2026-12-28

- Isolated to: `parseDump` in `scripts/database/dump-file.mjs`.
- Hypothesis: the parser and psql disagree about the end of a table, because the parser compares the line without looking at the carriage return.
- Expected effect: a dump writes a carriage return inside a value as `\r`, so a raw one means a damaged file: `parseDump` answers `{ ok: false }` and the restore stops before anything is changed.
- What actually happened: `parseDump` answers `{ ok: false }` for the row of the reproduction and for an ordinary row with a carriage return.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 3 no criterion covered a changed data file. A scenario added.
- Criterion touched: `FR-4`
