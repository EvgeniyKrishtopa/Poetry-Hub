# The banned sign-up check passes without the hook

- Change: `email-delivery-flag`
- Called from: `code-review`
- First seen: 2026-12-19
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-01: signing up with Google as a banned address shows the same notice whether or not `reject_banned_signup` is
registered, because the banned account still exists.

## Reproduce

`classify-google-callback-error.ts` maps both `user_banned` and the hook's refusal to `blocked`; a ban keeps the
`auth.users` row, so no new user is created and the hook does not run.

## Attempt 1 — 2026-12-19

- Isolated to: the check wording in `docs/environment.md` and `docs/security-post-deploy.md`.
- Hypothesis: the check was rewritten for Google without removing the existing account first.
- Expected effect: the check deletes the banned test account before signing up and reads the hook's own error text.
- What actually happened: both documents say so; `banned_emails` has no foreign key to the user, so the hash stays.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression — NFR-2; no test pins document wording. Not run against a hosted project
