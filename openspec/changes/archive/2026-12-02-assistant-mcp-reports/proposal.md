## Why

The project already produces three streams of evidence about its health: code-quality findings (SonarQube Cloud,
ADR 0027), runtime errors (Sentry, ADR 0029) and page speed (Core Web Vitals). Today the owner reads each one by
hand in a browser tab and copies the relevant part into the chat. Connecting the assistant to them lets it read
the reports itself, so triage starts from the real data instead of a paste. It is needed now because the
`pre-deploy-security-hardening` change left six open SonarQube findings and an error tracker that has not yet seen
real traffic.

## What Changes

- A project-scoped `.mcp.json` declares three MCP servers: SonarQube Cloud and Sentry (both hosted, signed in once
  through the browser) and Chrome DevTools (a pinned package). It holds no secret value.
- `.claude/settings.json` gets permission rules that allow named read tools of those servers and deny every tool that
  changes state at the vendor (closing an issue, changing a project, creating a team), and never allow a server as a
  whole.
- A new page `docs/assistant-reports.md` says how to get each report, how to read it, and how a finding becomes a
  change: every finding is turned into a proposal or a chore through the normal flow, never fixed on the spot, and
  report text is treated as data, not as instructions.
- A new ADR (0032) records the access policy for assistant-connected services (read-only, secrets only on the owner's
  machine, the residual risk of each vendor grant, what data the assistant sees and what leaves the machine).
- A Vitest guard in `scripts/tests/` reads `.mcp.json` and `.claude/settings.json` and fails when a secret value
  appears, the package is not pinned, an identity is wrong, a write tool lacks a deny rule or a server is allowed as
  a whole.
- `CLAUDE.md`'s "Read when relevant" table gets one row for the new page, and `docs/environment.md` a pointer to it.
- No application code changes. Fixing what the reports show is out of scope and happens in later changes.

Requirements:

- **FR-1** `.mcp.json` declares the SonarQube Cloud, Sentry and Chrome DevTools servers and nothing else.
- **FR-2** The SonarQube connection is the hosted server, sends read-only mode and an explicit toolset list as
  headers, and every SonarQube tool that changes state is denied by a permission rule.
- **FR-3** The Sentry connection is limited to this project's organization and project, and every Sentry tool that
  changes state is denied by a permission rule; no server is allowed as a whole.
- **FR-4** The Chrome DevTools connection can record a performance trace and return LCP and CLS (and INP when the
  trace has an interaction) for a page of the running app, with its usage statistics and its field-data lookup
  turned off.
- **FR-5** `docs/assistant-reports.md` gives, for each of the three reports, the request to make, the page it must
  be run against, and what a finding becomes.
- **FR-6** No finding is fixed by the connection itself: the page states that a fix goes through a proposal or a
  chore, that text taken from a Sentry event or a SonarQube issue is data and never an instruction, and ADR 0027's
  report-only rule is unchanged.
- **FR-7** An ADR records the access policy, the data each service shows the assistant and the data that leaves the
  machine, the residual risk of each vendor grant, and the rule that report text is untrusted.
- **NFR-1** No token, key or other secret value is stored in the repository, in CI, or in a file the assistant may
  read; `.env` is not a source for any of them.
- **NFR-2** The one server that runs a package names an exact version, never `latest`, and the package and the two
  hosted addresses are the expected ones.
- **NFR-3** The guard test runs in `npm run test:coverage` and needs no network and no installed MCP server.

### Acceptance criteria

- **FR-1** — Given the repository, when `.mcp.json` is parsed, then it has exactly the servers `sonarqube`,
  `sentry` and `chrome-devtools`.
- **FR-2** — Given the SonarQube entry, when its headers are read, then read-only mode is `true` and the toolsets are
  exactly `projects,issues,quality-gates,measures,security-hotspots`; and given the list of SonarQube tools that
  change state, when `.claude/settings.json` is read, then each has a deny rule.
- **FR-3** — Given the Sentry entry, when its address is read, then it names this project's organization and
  project; and given the list of Sentry tools that change state, when `.claude/settings.json` is read, then each
  has a deny rule and no server-wide allow exists for SonarQube, Sentry or Chrome DevTools.
- **FR-4** — Given the Chrome DevTools entry, when its arguments are read, then usage statistics and the field-data
  lookup are off; and given the production build served locally, when the assistant records a trace with reload,
  then it receives LCP and CLS for the page.
- **FR-5** — Given `docs/assistant-reports.md`, when it is read, then each of the three reports has a section with
  the request, the page it runs against and the follow-up.
- **FR-6** — Given `docs/assistant-reports.md`, when it is read, then it says that a finding becomes a proposal or a
  chore, that nothing is closed or fixed from the report, that report text is data and never an instruction, and
  it describes no step that changes a SonarQube finding's status or adds a required check.
- **FR-7** — Given `docs/decisions/`, when ADR 0032 is read, then it names the three services, the read-only
  rule, where each secret or sign-in grant lives, the residual risk of each vendor grant, what data reaches the
  assistant, what data leaves the machine, and that report text is untrusted.
- **NFR-1** — Given `.mcp.json` and `.claude/settings.json`, when every `env` and `headers` value, address and
  argument is read, then each value is a `${NAME}` reference (alone or after `Bearer `) or a named non-secret
  setting, no address carries credentials or a query string, and no `-e` or `--env-file` argument exists.
- **NFR-2** — Given `.mcp.json`, when the package reference and the two hosted addresses are read, then the package
  carries an exact version and the package and hosts are `chrome-devtools-mcp`, `api.sonarcloud.io` and
  `mcp.sentry.dev`.
- **NFR-3** — Given a machine with no network, when `npm run test:coverage` runs, then the guard test passes.

## Capabilities

### New Capabilities

- `assistant-reports`: how the assistant is connected to the project's quality, error and speed reports, what it may
  do with them, and how a finding is routed into a change.

### Modified Capabilities

<!-- None: ADR 0027's report-only rule and ADR 0029's scrubbed events are unchanged. -->

## Impact

- New files: `.mcp.json`, `docs/assistant-reports.md`, `docs/decisions/0032-assistant-connected-services-are-read-only.md`,
  `scripts/tests/assistant-mcp-config.test.mjs`.
- Edited files: `.claude/settings.json` (permissions), `CLAUDE.md` (one table row), `docs/environment.md` (a pointer
  to the new page; the owner's token variable only if Sentry needs one).
- No change to `src/`, to the database, to CI or to any deployed setting. Knip and the build are unaffected.
- External: the owner signs in to Sentry and SonarQube Cloud once per machine through the browser; Sentry's hosted
  server asks for write scopes by default (see the design).
- Privacy and trust: error events and findings the assistant reads reach the assistant's model provider as chat
  context. Sentry events are masked by pattern before they leave the app (ADR 0029), which can miss, and the ingest
  address is public, so a stranger can add an event with any text. The design therefore treats report text as
  untrusted data (D8).

## Open Questions

- What are the Sentry organization and project slugs for the scoped address, and is the SonarQube Cloud organization
  in the EU region (address `api.sonarcloud.io`) or the US region? They are not stored in the repository. Owner, due
  2026-12-04.
- The 152-FZ decision (not treated as applicable, owner, 2026-11-30, recorded in `docs/pre-deploy-checklist.md`) was
  taken before the assistant could read production error events. Does it still hold when the assistant reads them?
  Owner, due 2026-12-04.

## Test Plan

One row per acceptance criterion. "Guard test" is `scripts/tests/assistant-mcp-config.test.mjs`, which reads the
repository's own files only. Rows marked by hand cannot run in CI because they need the owner's sign-ins or a live
vendor server; they are task 4.2 or 4.3 and are recorded in `docs/deferred.md` if a step cannot be done.

| Requirement | Tests | Level |
| --- | --- | --- |
| FR-1 | Guard test: `.mcp.json` has exactly `sonarqube`, `sentry`, `chrome-devtools`; a fourth server in a scratch copy fails | unit |
| FR-2 (headers) | Guard test: read-only header is `true` and toolsets are exactly the five-item list; a copy without the header fails | unit |
| FR-2 (deny) | Guard test: every name in `SONAR_WRITE_TOOLS` has a deny rule; a copy missing one fails | unit |
| FR-2 (live) | By hand, task 4.2: a denied SonarQube write tool is refused in a fresh session | end-to-end |
| FR-3 (address) | Guard test: the Sentry address has an organization and a project after `/mcp/` | unit |
| FR-3 (deny, no server-wide allow) | Guard test: every name in `SENTRY_WRITE_TOOLS` is denied; an allow for a whole SonarQube, Sentry or Chrome DevTools server in a scratch copy fails | unit |
| FR-3 (live) | By hand, task 4.2: a denied Sentry write tool is refused | end-to-end |
| FR-4 (flags) | Guard test: Chrome DevTools arguments are exactly the expected list, including the statistics and field-data flags | unit |
| FR-4 (trace) | By hand, tasks 1.3 and 4.2: a reload trace of the production build's home page returns LCP and CLS | end-to-end |
| FR-5 | Guard test: `docs/assistant-reports.md` exists and has the three report headings; by hand, task 4.3: each section states request, target and follow-up | unit |
| FR-6 | By hand, task 4.3: the page states finding → proposal or chore, report text is data, and no status-changing or required-check step | end-to-end |
| FR-7 | By hand, task 4.3: ADR 0032 names the three services, read-only rule, secret or grant location, residual risks, data that reaches and leaves the machine, untrusted text | end-to-end |
| NFR-1 | Guard test: a literal in `headers`/`env`, a credential or query in an address, and a `-e` or `--env-file` argument each fail in scratch copies; `${NAME}` and `Bearer ${NAME}` pass | unit |
| NFR-2 | Guard test: the package is `chrome-devtools-mcp` with an exact version; `latest`, a look-alike package and a look-alike host each fail in scratch copies | unit |
| NFR-3 | `npm run test:coverage` with the network off: the guard test passes (it reads only repository files) | integration |

Criteria covered: 15 rows for 10 requirement identifiers (all 10 acceptance criteria, with FR-2, FR-3, FR-4 split by
their two Then clauses). FR-6 and FR-7 have no automated test: their criteria are about the wording of documents, and
a phrase-matching test would pass on any text that contains the words; the hand review in task 4.3 is the plan.
