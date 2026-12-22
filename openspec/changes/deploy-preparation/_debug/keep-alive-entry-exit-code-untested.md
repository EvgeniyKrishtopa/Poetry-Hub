# The keep-alive entry script's exit code and output streams are tested nowhere

- Change: `deploy-preparation`
- Called from: `code-review`
- First seen: 2026-12-22
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-07 (CONFIRMED, Gate 5 of the group 3 review): `scripts/keep-alive.mjs`, the entry that `npm run keep-alive` runs,
has no test. It holds the two lines that decide what the workflow sees: which stream the lines go to
(`ok ? console.log : console.error`) and the exit code (`process.exitCode = ok ? 0 : 1`). The unit tests assert the
`{ ok, lines }` value `pingDatabase` returns, not what the entry does with it. A flipped exit code turns every failure
into a green run, and nothing fails.

## Reproduce

Back up `scripts/keep-alive.mjs` to the scratchpad, change `process.exitCode = ok ? 0 : 1;` to
`process.exitCode = 0;`, and run
`npx vitest run scripts/tests/keep-alive.test.mjs scripts/tests/keep-alive-workflow.test.mjs`.
Twice in a row: 29 passed, none failed. By hand, with only the key set, the mutated entry printed its failure line
and exited 0. Restored by copying the backup back (`diff` identical, `git status` clean).

## Attempt 1 — 2026-12-22

- Isolated to: the entry `scripts/keep-alive.mjs`. No test imports or runs it; the only mention in the tests is the
  `package.json` script string in `keep-alive-workflow.test.mjs`. Its sibling entry has such a test (the
  `check-hosted-config` case in `scripts/tests/hosted-config-run.test.mjs`, run with `spawnSync`).
- Hypothesis: the tests were written against the module that takes injected I/O (design D5), and the entry was left to
  the one-off hand run of task 3.3, which saw the exit codes once and pinned nothing.
- Expected effect: a test that runs the real entry as a child process. Neither variable set: exit 0, the notice on
  stdout, stderr empty. Only the key set: exit 1, stderr names `SUPABASE_URL`, stdout empty. Against a local
  `node:http` server on an ephemeral port: 200 gives exit 0 and `keep-alive: status 200` on stdout, and the server saw
  the `apikey` header; a 302 to a second server gives exit 1 and `keep-alive: status 302` on stderr, and the second
  server is never hit; a 401 whose body quotes the key gives exit 1, with neither the body nor the key in either
  stream. Re-running the phase 1 scenario (exit code forced to 0) must then fail the failure cases, and pass again once
  the entry is restored. The child must be started asynchronously: `spawnSync` would block the event loop the local
  server needs to answer.
- What actually happened: five cases were added to `scripts/tests/keep-alive.test.mjs` (a `describe` that runs the real
  entry with `spawn`, two cases with no network and three against local `node:http` servers); with the entry intact all
  28 script tests pass. With the exit code forced to 0 (the phase 1 scenario) three failed: only the key set, the 302
  and the 401. With the stream choice swapped (`ok ? console.error : console.log`) five failed. The entry was restored
  from the scratchpad copy each time (`diff` identical).
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 1 regression. The criterion exists and is clear (FR-4, "Refused read": the run fails; "Awake project": it succeeds), so the spec is untouched; the tests above now pin it
