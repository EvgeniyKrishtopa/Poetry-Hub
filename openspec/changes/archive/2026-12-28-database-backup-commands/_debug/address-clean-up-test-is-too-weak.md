# The test of the local clean-up does not see a kept address

- Change: `database-backup-commands`
- Called from: `code-review` (CR-08, CONFIRMED; the code is right, the test is weak; group 2, commit 8b9c5ac1; the owner chose to fix everything)
- First seen: 2026-12-28
- Limit in force: `maxFixAttempts: 2`

## Failure

The assertion on the identities stops before the address, and `phone_change` is not asserted.

## Reproduce

The identity's address replaced by the original one in a copy of the scripts: all tests pass.

## Attempt 1 — 2026-12-28

- Isolated to: `scripts/tests/database-load-script.test.mjs`.
- Hypothesis: the test matches the beginning of an SQL text instead of what is loaded.
- Expected effect: the test compares the whole loaded rows of both account tables, so a kept address or phone fails it.
- What actually happened: with the address, the phone or the profile data kept in a copy of the scripts, the tests fail.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression risk only: `NFR-4` already says it, and the tests now compare whole rows
