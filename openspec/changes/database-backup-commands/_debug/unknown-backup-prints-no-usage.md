# An unknown backup name prints no usage

- Change: `database-backup-commands`
- Called from: `code-review` (CR-01, CONFIRMED; group 2, commit 8b9c5ac1; the owner chose to fix everything)
- First seen: 2026-12-28
- Limit in force: `maxFixAttempts: 2`

## Failure

FR-3 asks for the usage and the list when `--backup` is unknown; the command prints the reason and the list only.

## Reproduce

`runRestore` with `--target local --backup typo`: four lines, none with the usage. Twice in a row.

## Attempt 1 — 2026-12-28

- Isolated to: `chooseBackup` in `scripts/database/restore.mjs`.
- Hypothesis: the usage is added only where the options themselves are refused, not where the name is looked up on the disk.
- Expected effect: the refusal of an unknown or unusable backup holds the usage line before the list.
- What actually happened: the real command with `--backup typo` prints the reason, "nothing was changed", the usage and the list.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression against `FR-3`; the test of the three unusable names now asserts the usage line
