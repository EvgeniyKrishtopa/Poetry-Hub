# Test plan

One row per scenario of the spec deltas.

| Requirement | Tests | Level |
| --- | --- | --- |
| FR-1 | Flag reader: unset variable means off | unit |
| FR-1 | Flag reader: `1`, `TRUE`, empty string mean off; only `true` means on | unit |
| FR-2 | Sign-in panels render, flag off: Google button only, no field, captcha, submit or cross-link | unit |
| FR-2 | Sign-in panels, flag off, `error=recovery-failed` and `confirm-failed`: no alert, no offer | unit |
| FR-2 | Google button, flag off, `error=google-cancelled`: notice shown | unit |
| FR-2 | Sign-in panel, flag off, session-expired flag set: notice shown | unit |
| FR-3 | Sign-up panels, flag off: Google button only, no field, captcha or cross-link | unit |
| FR-4 | Four actions, flag off, valid input: `unavailable`, no Supabase client, allowance or recovery check | unit |
| FR-4 | Four actions, flag off, invalid input: validation errors, no Supabase client | unit |
| FR-4 | New-password action, flag off, recovery session: `unavailable`, session not read | unit |
| FR-5 | New-password page, flag off, with and without `status`: redirect to plain `/login`, no session read | unit |
| FR-5 | Production server, flag off: `/reset-password` ends on `/login` (task 5.1) | end-to-end |
| FR-6 | Both confirmation reads, flag off: failed outcome, no `verifyOtp`, no client | unit |
| FR-6 | Production server, flag off: `/auth/confirm` of each type answers 303 to its error address (task 5.1) | end-to-end |
| FR-7 | Flag-off tests above assert the older password and letter requirements are absent | unit |
| FR-7 | Existing unit tests pass with the flag on; recorded browser scenarios replay green (task 5.2) | end-to-end |
| FR-8 | Hosted comparison: Email provider enabled is a mismatch | unit |
| FR-8 | Hosted comparison: sign-ups disabled, or Google off, are mismatches | unit |
| FR-8 | Hosted comparison: each of the three fields missing is a mismatch | unit |
| FR-9 | Case row, flag off, unwarned harmful-content case: no warning button, other actions present | unit |
| FR-9 | Warning action, flag off: missing-config failure, no send, no mark | unit |
| FR-9 | Ground choice, flag off and on: the warning sentence is absent or present, from both openings | unit |
| FR-10 | Block and ban, flag off: notice `skipped`, no send, no log row, success line without email text | unit |
| FR-10 | Delete poem, flag off: no send, no failed-notice stored | unit |
| FR-10 | Delete collection, flag off: no send, no failed-notice stored | unit |
| FR-11 | Block on an unwarned case, flag off: runs with no confirmation | unit |
| FR-11 | Ban on an unwarned case, flag off: confirmation without early-block line | unit |
| FR-11 | Case warned 2 hours ago, flag off: block still confirms the open deadline | unit |
| NFR-1 | Flag reader imports `server-only`; production build with the flag off succeeds, `/login` and `/signup` keep their rendering mode (task 5.1) | end-to-end |
| NFR-2 | Direct calls to hosted Auth are each refused (deploy-time, recorded in `docs/deferred.md`) | end-to-end |
| NFR-2 | Owner follows the checklist on an empty project (deploy-time, recorded in `docs/deferred.md`) | end-to-end |
