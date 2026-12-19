# The blocked-account launch check sits among the email-only steps

- Change: `email-delivery-flag`
- Called from: `code-review`
- First seen: 2026-12-19
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-01: `docs/pre-deploy-checklist.md` requires the direct call with a blocked account's token, while
`docs/environment.md` marks that step as email-only and nothing says where the token comes from.

## Reproduce

Compare section 7 of the checklist with step 4 of the Password recovery item of the Deploy checklist.

## Attempt 1 — 2026-12-19

- Isolated to: the Deploy checklist of `docs/environment.md`.
- Hypothesis: the whole of steps 2 to 5 was marked email-only, although the direct call does not need a letter.
- Expected effect: a launch item of its own with the Google-only steps and the way to read the token, linked from the
  checklist; the email-only step keeps only the letter run.
- What actually happened: both documents now point at the same "Blocked account" launch item.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression — NFR-2; no test pins document wording
