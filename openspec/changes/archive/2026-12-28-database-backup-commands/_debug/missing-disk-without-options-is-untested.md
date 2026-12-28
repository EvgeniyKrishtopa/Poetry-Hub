# No test notices a disk created by a run without options

- Change: `database-backup-commands`
- Called from: `code-review` (CR-07, CONFIRMED; the code is right, the test is missing; group 2, commit 8b9c5ac1; the owner chose to fix everything)
- First seen: 2026-12-28
- Limit in force: `maxFixAttempts: 2`

## Failure

Without the check in `refuseWithChoices`, `npm run db:restore` on a Mac without the disk would create one and ask for a new password.

## Reproduce

The check removed in a copy of the scripts: all tests pass.

## Attempt 1 — 2026-12-28

- Isolated to: `scripts/tests/database-restore.test.mjs`.
- Hypothesis: the test without a disk uses valid options, so it reaches the other check only.
- Expected effect: a test without a disk and without options fails when the check is removed.
- What actually happened: with the check removed in a copy of the scripts, the new case fails.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression risk only: `NFR-2` and `FR-3` already say what must happen, and a test now pins it
