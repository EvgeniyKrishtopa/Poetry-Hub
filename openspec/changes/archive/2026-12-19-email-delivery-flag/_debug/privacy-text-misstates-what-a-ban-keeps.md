# The privacy policy text misstates what a ban keeps

- Change: `email-delivery-flag`
- Called from: `code-review`
- First seen: 2026-12-19
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-01: `docs/launch-texts.md` says a ban keeps a hash instead of the address.

## Reproduce

Read `apply_restriction` and `admin_ban_user` in `supabase/migrations/20261117170000_violation_review.sql`: the
`auth.users` row stays; only sessions are deleted.

## Attempt 1 — 2026-12-19

- Isolated to: section 7 of the policy text.
- Hypothesis: the text was written from the ban-list rule alone, without the account row.
- Expected effect: the text says the account stays, sign-in is closed, and the hash is kept in addition.
- What actually happened: section 7 now says exactly that, matching the two functions.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression — NFR-2 asks for ready text; no test pins document wording
