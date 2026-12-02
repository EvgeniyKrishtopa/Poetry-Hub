# No test for a refused upload showing the save failure

- Change: `pre-deploy-security-hardening`
- Called from: `code-review`
- First seen: 2026-11-28
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-06: FR-11 "Refusal in the app" has no test. Only outages (502, network) are tested, so a refusal could be
classified as an expired session or a blocked account and the suite would pass.

## Reproduce

Add `if (code === "AccessDenied") return "restricted";` before the status read in
`shared/lib/supabase/classify-error.ts`, run the authors and poem-management DAL tests: green, twice.

## Attempt 1 — 2026-11-28

- Isolated to: the three upload paths' DAL tests (`replacePhoto`, `createOwnPoem`, `updateOwnPoem`).
- Hypothesis: no test feeds them the refusal Storage returns when the cap trigger raises. Its shape on the local
  stack: `StorageApiError`, `status: 400`, `statusCode: "403"`, `code: "AccessDenied"`.
- Expected effect: with that shape tested, the same break turns the DAL tests red; unbroken, they pass with
  `unknown`, no row write and the old photo kept.
- What actually happened: with the break the tests are red; without it they pass (4468 app tests, 940 database tests).
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 (the criterion existed and the code met it; a test now pins FR-11 "Refusal in the app")
