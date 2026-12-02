# No test notices if the upload cap loses its advisory lock

- Change: `pre-deploy-security-hardening`
- Called from: `code-review`
- First seen: 2026-11-28
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-06: the lock is what makes the cap strict under parallel uploads (FR-11), and pgTAP does not look for it.

## Reproduce

Recreate `cap_author_folder_objects()` on the local database without the `pg_advisory_xact_lock` line and run
`npx supabase test db`: green, twice. Restore the function afterwards.

## Attempt 1 — 2026-11-28

- Isolated to: `supabase/tests/upload_caps.test.sql`.
- Hypothesis: every assertion runs in one session, where the lock changes no outcome.
- Expected effect: an assertion that this session holds the folder's advisory lock after an accepted insert turns
  the break red; unbroken, all pgTAP tests pass. The parallel burst itself stays a recorded measurement
  (task 6.5).
- What actually happened: with the break the tests are red; without it they pass (4468 app tests, 940 database tests).
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 (the criterion existed and the code met it; a test now pins the lock behind FR-11)
