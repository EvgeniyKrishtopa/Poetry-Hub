# Some report paths had no assertion

- Change: `pre-deploy-security-hardening`
- Called from: `code-review`
- First seen: 2026-12-01
- Limit in force: `maxFixAttempts: 2`

## Failure

Gate 5: a public query's own refused key and invalid row, three task 9.4 sites, a schema refusal and the masking of a
line's reason and status were not asserted, so removing a send would leave the tests green.

## Reproduce

Read of the tests named by the review: no assertion on the reporter for those paths.

## Attempt 1 — 2026-12-01

- Isolated to: the group's tests; no production code.
- Hypothesis: older tests assert `console.error`, which the reporter also calls, so they pass either way.
- Expected effect: each path has a test that watches the reporter.
- What actually happened: the new tests pass against the unchanged code.
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression (the criteria were right; the tests did not pin them)
