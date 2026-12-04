# 0027. Static analysis is report-only

## Status

Accepted (2026-12-04). Proposed on 2026-12-02. The requirement is FR-17 of `pre-deploy-security-hardening`; the owner
set the project up, chose to send the settings file to `main` on its own, and on 2026-12-04 confirmed the decision
from a summary of it and its consequences.

## Context

ESLint, TypeScript, knip and the dependency audit do not look for the problems a general static analyser finds:
accessibility slips, regular expressions that backtrack badly, risky use of the environment. The project wants those
findings in front of the owner without a new gate that can stop a merge, and without a new secret in CI.

SonarQube Cloud offers two ways to analyse a repository. CI-based analysis needs a token in the repository's secrets
and a workflow step. Automatic analysis needs neither: the hosting service reads the repository itself.

## Decision

1. **SonarQube Cloud, free plan, automatic analysis** (project `EvgeniyKrishtopa_Poetry-Hub`). No workflow runs it
   and no token is added to CI, so the workflows stay free of secrets.
2. **Report-only.** Its result is a status on the pull request, not a required check: the `main` ruleset keeps its six
   checks (`typecheck`, `lint`, `test`, `build`, `knip`, `deps-audit`). A finding never blocks a merge.
3. **Settings in `.sonarcloud.properties`** at the repository root: `sonar.sources=src,scripts`; every `tests/`
   folder and `*.test.*` file is marked as test code; `*.d.ts` is excluded. Recorded scenarios and `supabase/` lie
   outside the sources. Automatic analysis reads this file from the default branch only, so a change to it takes
   effect once it is on `main`.
4. **Coverage of pull requests.** The free plan analyses `main` and pull requests into `main`. Checked on
   2026-12-02: PR #310 (into `main`) was analysed, PR #311 (a group branch into its parent) was not. A group's
   own pull request therefore shows no analysis until the parent's pull request into `main` is opened.
5. **Findings are triaged by the owner, not by a deadline.** The first report (2026-12-02) held 6 open issues, none
   of high severity; they are listed under task 12.3 of the change.

## Alternatives Considered

- **CI-based analysis with a token.** Analyses every branch and can import coverage, but adds a secret and a
  workflow, which FR-17 rules out.
- **A required check.** Would make the merge depend on a third-party service and on rules the project does not
  control. Rejected for a first report that still has to be triaged.
- **No analyser.** Leaves accessibility and backtracking findings to chance.

## Consequences

- No secret, no workflow and no new required check: nothing in CI can break because of the analyser.
- The analysis is late for most of the work: a change that lives on a long parent branch is analysed only when its
  pull request into `main` opens. That is acceptable because the analysis is advice, not a gate.
- Automatic analysis has no coverage import, no analysis logs and no branch analysis besides `main`. The project's
  own coverage threshold stays in Vitest.
- The analyser's rules change over time, so a new finding can appear without a code change.
