# The workflow test passes when the two inputs sit on a step other than the one that runs the script

- Change: `deploy-preparation`
- Called from: `code-review`
- First seen: 2026-12-22
- Limit in force: `maxFixAttempts: 2`

## Failure

CR-08 (CONFIRMED, Gate 5 of the group 3 review): `scripts/tests/keep-alive-workflow.test.mjs` checks the "inputs come
from `vars.`" requirement (NFR-2) with `workflowText.toContain(...)` over the whole file. The inputs reach the script
only if they sit under the `npm run keep-alive` step (design D6). On any other step the script gets no variables, prints
the green "not configured" notice four times a day and reads nothing, and the test still passes.

Also fixed in the same commit, as a style nit of the same file: `expect(actions.sort())` is a call inside a call
(`docs/code-style.md`, "One step per line").

## Reproduce

Back up `.github/workflows/keep-alive.yml` to the scratchpad, move its `env:` block (both inputs) from the
`- run: npm run keep-alive` step to the `actions/checkout` step, and run
`npx vitest run scripts/tests/keep-alive-workflow.test.mjs`. Twice in a row: 6 passed, none failed. Restored by copying
the backup back (`diff` identical, `git status` clean).

## Attempt 1 — 2026-12-22

- Isolated to: the test "references no secret, and takes both inputs from repository variables". Its two
  `toContain` assertions look at the whole file. The "one run step" test finds the run line but never reads what
  follows it.
- Hypothesis: the assertion was written for the strings (is the input a `vars.` value, not a secret) and not for
  where they sit, so it checks the file's content and not the step's.
- Expected effect: the test reads the lines that belong to the `- run: npm run keep-alive` step (the lines after it
  that are indented deeper than its dash, up to the next step) and expects exactly its `env:` block holding the two
  `vars.` inputs. With the `env:` block moved to the checkout step (the phase 1 scenario) it fails naming the missing
  lines, and with the workflow restored it passes. The `no secrets` assertion stays on the whole file. In the same
  edit `expect(actions.sort())` becomes two lines, the sorted list named first.
- What actually happened: `keep-alive-workflow.test.mjs` gained `readStepLines` and the case "hands both inputs, from
  repository variables, to the step that runs the script"; the `no secrets` check became its own case; the sorted list is
  named before `expect`. On the real file all 7 pass. With the `env:` block moved to the checkout step (the phase 1
  scenario) that one case failed (`expected [] to deeply equal [ '        env:', …(2) ]`) and the other 6 passed. The
  workflow was restored from the scratchpad copy (`diff` identical).
- Verdict: matched

## Outcome

- Fixed on attempt 1 of 2
- Spec case: 2 ambiguous criterion. The Then line of "Workflow as committed" said the inputs "come from `vars.`" without naming the step, so inputs on another step were a legal reading; the line now says they are set as environment variables of the step that runs `npm run keep-alive`
- Criterion touched: `NFR-2`
