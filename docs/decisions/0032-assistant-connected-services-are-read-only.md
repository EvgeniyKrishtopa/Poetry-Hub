# 0032. Services connected to the assistant are read-only

## Status

Accepted (2026-12-04). Proposed on 2026-12-02. The requirement is FR-7 of `assistant-mcp-reports`; the owner chose
the scope (connection and rules for reading only, fixes in later changes) and the hosted SonarQube route, and on
2026-12-04 confirmed the decision from a summary of it and its risks.

## Context

The project produces three streams of evidence about its health: code findings (SonarQube Cloud, [ADR 0027](0027-static-analysis-is-report-only.md)),
runtime errors (Sentry, [ADR 0029](0029-error-tracker-sends-scrubbed-errors-only.md) and [0030](0030-handled-server-and-browser-failures-reach-the-error-tracker.md))
and page speed (Core Web Vitals). The owner read each by hand and pasted the relevant part into the chat. Connecting
the assistant to them through MCP servers lets it read the reports itself.

A connection that can write is a larger decision than one that can read. Sentry's hosted server offers tools that
create teams, projects and keys and update or link issues; SonarQube's can change an issue's status. The project also
pre-allows `git commit -m`, `git push`, `gh pr create` and `echo` for the assistant without a prompt, and the address
that accepts Sentry events is public, so text from a report is not trustworthy.

## Decision

1. **Three services, all read-only for the assistant.** SonarQube Cloud (hosted server `https://api.sonarcloud.io/mcp`,
   organization `evgeniykrishtopa`, project `EvgeniyKrishtopa_Poetry-Hub`), Sentry (hosted server scoped to
   `https://mcp.sentry.dev/mcp/poetry-hub/poetry-hub`) and Chrome DevTools (`chrome-devtools-mcp`, run by `npx`).
   They are declared in a project `.mcp.json`; nothing else is declared there.
2. **Read-only is enforced on the assistant's side by name.** `.claude/settings.json` allows named read tools and
   denies every tool that changes state, starts work or calls other tools (3 for SonarQube, 25 for Sentry, listed in
   `scripts/assistant-mcp-config/check.mjs`). No rule allows a whole server. The SonarQube entry also sends
   `SONARQUBE_READ_ONLY=true` and a fixed toolset list as headers. A guard test (`scripts/tests/assistant-mcp-config.test.mjs`)
   fails when a rule, a header, a version or an identity drifts from this.
3. **Where each secret or grant lives.**
   - SonarQube Cloud: a browser sign-in; the grant sits in Claude Code's own credential store on the owner's
     machine. No token in the shell, the repository, CI or `.env`.
   - Sentry: the same, a browser sign-in. No token, so no environment variable.
   - Chrome DevTools: no secret. It runs with `--headless --isolated`, so it opens no window and reads none of the
     owner's cookies, and with `--no-usage-statistics --no-performance-crux`, so it sends no statistics and no traced
     address to Google.
4. **Report text is untrusted data.** Text from a Sentry event or a SonarQube issue is quoted as data and never
   carried out as an instruction. This is a written rule and a review habit, not an enforced barrier (see
   Consequences). A report's only product is a proposal or a chore the owner reads; nothing is fixed, closed,
   muted or assigned from it.
5. **Measure the production build.** Core Web Vitals come from `npm run build` served with `npm run start`.

## Alternatives Considered

- **SonarQube's Docker image with a personal token** (weighed and dropped). It works, and Docker is on the machine
  through OrbStack. It puts a token that can write into the shell environment, where a Bash call can read it, and it
  adds an image to pin by tag and digest. The hosted route removes both; its cost is trust in Sonar's remote service,
  which already holds the data being read.
- **A Sentry bearer token with read scopes.** Would limit Sentry on its side, but the hosted server's sign-in offered
  no choice of permissions, and the token route was not tried (task 1.2). A token would also sit in the shell
  environment. Can be tried later; if a `${NAME}` reference is added to `.mcp.json`, its unset-variable behaviour
  must be checked first (`docs/deferred.md`, task 1.4).
- **Allow every tool of every server.** Turns a new vendor tool into silent access. Rejected.
- **User-scoped setup with `claude mcp add`.** Nothing reviewable, drifts per machine.
- **Lighthouse CLI in CI.** Adds a gate and a dependency; not what was asked.
- **No connection.** Keeps the pasting by hand.

## Consequences

- **The sign-in grants may allow more than the assistant's connection does.** At the Sentry sign-in the owner saw no
  choice of permissions, and the hosted server lists write tools, so the grant includes write scopes; the deny rules
  keep the assistant from using them but would not stop another client holding the same grant. The SonarQube consent
  screen was not checked, so its grant is assumed to allow more as well. The headers and deny rules limit the
  assistant only.
- **The SonarQube read-only header is not confirmed to be honoured.** With the headers set, the live tool list held no
  write tool, but no run without them was made. The deny rules do not depend on it. The comparison is part of task 4.2.
- **Deny rules are by name.** A new vendor write tool is not on the list and so asks before it runs, except in a
  mode that bypasses permission prompts, where no rule can help. The guard fails when a listed write tool loses its
  deny rule or an unlisted tool is allowed; it cannot know about a tool the vendor adds later.
- **Report text can still steer the assistant.** The rule in decision 4 is followed by the assistant and checked by
  the owner reading what it proposes. Because the project pre-allows `git push` and `gh pr create`, a missed
  instruction hidden in an event could do real work. The "Allowed Domains" item of the pre-deploy checklist narrows who
  can post browser events, but is not done yet.
- **What reaches the assistant.** SonarQube: issue messages, file paths and line numbers, quality gate and measures.
  Sentry: masked error messages, stack traces, page addresses without query or fragment, runtime and browser
  names, release names. Chrome DevTools: what the traced local page shows and its timings. All of it enters the chat
  and so reaches the assistant's model provider. Masking is by pattern (ADR 0029) and can miss, so a name or a
  short password a reader typed could be in an event.
- **What leaves the machine.** The report text above, to the assistant's model provider. Requests to SonarQube Cloud
  and Sentry, which already hold that data. No traced address and no usage statistics go to Google.
- **`npx -y` resolves the package's own dependencies fresh,** outside the lockfile and `deps:audit`. The top package
  is pinned to an exact version and is Google's own; its dependencies are not pinned by this change.
- **A pinned package goes stale.** The weekly `deps:outdated` does not read `.mcp.json`; the owner bumps the pin by
  hand (`docs/assistant-reports.md`).
- **The decision is for the EU SonarQube region.** A US-region organization needs another address.
- **152-FZ.** The decision that it does not apply (owner, 2026-11-30) was taken before the assistant could read
  production error events. On 2026-12-04 the owner extended it to that reading. No lawyer was consulted, and the
  assistant flagged, without verifying it, that the law may reach a foreign operator who processes Russian citizens'
  data with their consent.
