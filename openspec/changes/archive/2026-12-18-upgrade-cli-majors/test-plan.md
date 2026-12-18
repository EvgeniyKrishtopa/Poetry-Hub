# Test Plan

Manual checks are recorded in the run's report; the Supabase CLI does not run in CI.

| Requirement | Tests | Level |
| --- | --- | --- |
| FR-1: env file naming another project | `scripts/tests/hosted-config-run.test.mjs`: the child environment and arguments carry the named ref when the caller's environment names another. Manual scratch-folder run with env files and its control (task 1.6) | integration |
| FR-1: explicit remote target, no deprecated flag | `scripts/tests/hosted-config-run.test.mjs`: arguments hold `--remote=<ref>` and no `--linked`; the error message does the same (task 1.3) | unit |
| FR-2: hosted commands name the project | `grep` over the current docs and the seed comment (task 1.4); manual, no automated test | integration |
| FR-3: local database workflow | `db reset` and pgTAP run on the old and the new CLI, compared by test name (tasks 1.1, 1.5); local, not in CI | end-to-end |
| FR-4: OpenSpec held to its major | `.ncurc.cjs` entry with a reason; `npm run deps:outdated` does not name the package (task 1.7) | integration |
| NFR-1: checks green | The six CI checks and `npm run deps:outdated` (task 1.8) | integration |
