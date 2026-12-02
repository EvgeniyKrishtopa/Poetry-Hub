# An outage on the auth forms leaves no trace

- Change: `pre-deploy-security-hardening`
- Called from: `code-review`
- First seen: 2026-12-01
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-01: Supabase Auth answering 503 on sign-in, sign-up, sign-out, recovery request or password change writes no line
and sends nothing.

## Reproduce

`npx vitest run auth/tests/actions/reported-failures`: the five outage cases fail twice in a row.

## Attempt 1 — 2026-12-01

- Isolated to: `auth.actions.ts`, which reports a rate limit only.
- Hypothesis: these sites never had a log line, so the sweep of existing lines missed them.
- Expected effect: each outage writes one line with reason and status and sends once; wrong credentials send nothing.
- What actually happened: the five outage cases pass; wrong credentials report nothing.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 2 ambiguous criterion (FR-19 now names the auth forms' outages, tagged "added by defect fix")
- Criterion touched: `FR-19`
