## Context

The project has three evidence sources the owner reads by hand: SonarQube Cloud (automatic analysis on the free plan,
project `EvgeniyKrishtopa_Poetry-Hub`, report-only by ADR 0027), Sentry (`@sentry/nextjs`, ADR 0029 and 0030, off until
`NEXT_PUBLIC_SENTRY_DSN` is set) and Core Web Vitals (not measured anywhere yet). The assistant can already drive a
browser through the Playwright MCP server shipped with the harness. No `.mcp.json` exists, and `.claude/settings.json`
has no MCP rules. It does pre-allow `Bash(echo:*)`, `Bash(git commit -m *)`, `Bash(git push:*)` and
`Bash(gh pr create:*)`, which matters for D8.

Facts checked on 2026-12-02 against the vendors' own documentation:

- **SonarQube Cloud MCP, hosted** (`https://api.sonarcloud.io/mcp`; `https://api.sonarqube.us/mcp` for a US-region
  organization): Claude Code is a supported OAuth client, so the owner signs in once in a browser and no token is
  stored in the shell or the repository. For the server's HTTP mode, Sonar documents `SONARQUBE_READ_ONLY` and
  `SONARQUBE_TOOLSETS` as request headers that can only narrow what the server offers. Whether the hosted server
  honours them with an OAuth sign-in is not yet confirmed (task 1.1).
- **Sentry MCP** (hosted, `https://mcp.sentry.dev/mcp`): OAuth sign-in. The address can carry the organization and
  project (`/mcp/{org}/{project}`); a scoped connection defaults every call to them and hides discovery tools. The
  OAuth grant includes write scopes (`project:write`, `team:write`, `event:write`) and the documentation shows no
  read-only switch for the hosted server. Sentry's own CLI offers `--read-only` scopes, which shows the vendor treats
  it as a real need.
- **Chrome DevTools MCP** (v1.14.0 on npm): `performance_start_trace` takes `reload` and `autoStop` and reports Core
  Web Vitals; it has `--headless`, `--isolated`, `--no-usage-statistics` and `--no-performance-crux`. Usage
  statistics are on by default.
- **The Sentry address that accepts events is public** (`docs/environment.md`: "a public write-only address"), so
  anyone can post an event with any text, and that event never passes the app's masking. ADR 0029 also says masking is
  by pattern and can miss.
- The owner runs local Supabase on OrbStack, so Docker exists on the machine; the SonarQube container route was
  weighed and dropped (D2).

## Goals / Non-Goals

**Goals:**

- The assistant can read findings, errors and vitals itself, with no secret in the repository and none in the
  owner's shell, unless task 1.2 finds that Sentry needs a read-only token.
- The assistant's own connections cannot change state at SonarQube or Sentry. Where a vendor grant could still write
  for another client, the design says so and does not claim more.
- Text that comes from a report is treated as data, never as an instruction.
- A mistake in the setup (a pasted token, a floating version, a missing deny rule, a server-wide allow, a look-alike
  host) fails a test.

**Non-Goals:**

- Fixing any finding, error or slow page. Each becomes its own proposal or chore.
- Automatic or scheduled report pulls, dashboards, or alerts.
- A required CI check or any new secret in CI (ADR 0027 stays as it is).
- Real-user monitoring of vitals in the app (`web-vitals`, `useReportWebVitals`). That is a product change, not a
  connection.

## Decisions

### D1. One project-scoped `.mcp.json`, secrets by reference

The three servers live in `.mcp.json` at the repository root, so a fresh clone gets the same setup and Claude Code
asks the owner to approve each project server before first use. A private value, if one ever appears (a Sentry bearer
token, task 1.2), is written as `${NAME}` and resolved from the owner's shell, exported per session and not put in a
profile file. A setting that is not private (a read-only flag, a toolset list) is written literally, so it is visible
and testable. Alternatives: user-scoped setup with `claude mcp add` (nothing reviewable, drifts per machine); tokens
in `.env` (reads of `.env` are denied for the assistant, and NFR-1 forbids it).

### D2. SonarQube through the hosted server with OAuth

The `sonarqube` entry is `{"type": "http", "url": "https://api.sonarcloud.io/mcp", "headers": {"SONARQUBE_READ_ONLY":
"true", "SONARQUBE_TOOLSETS": "projects,issues,quality-gates,measures,security-hotspots"}}`: no container, no token,
no image to pin. The owner signs in once with `/mcp`; the grant sits in Claude Code's own credential store, out of
reach of a Bash call. The headers are literal so that the guard test sees exactly what is sent. They are an
assistant-side limit, like the deny rules of D5: another client holding the same grant would not send them. Task 1.1
checks that the hosted server honours the headers, looks at what the consent screen grants, and lists the tools; the
state-changing ones go into `SONAR_WRITE_TOOLS` and into deny rules (D5), so that a server that ignores the headers
still cannot change an issue through the assistant.

Alternative weighed and dropped: the vendor's Docker image with a personal token that expires. It works (Docker is on
the machine through OrbStack) but puts a token that can write into the shell environment, where a Bash call can read
it, and adds an image to pin by tag and digest. The hosted route removes both. Its cost is trust in Sonar's remote
service, which already holds the data being read.

Note that automatic analysis covers only `main` and pull requests into `main` (ADR 0027, point 4), so reports on a
long-lived branch are empty until its PR into `main` is open.

### D3. Sentry: scoped address, deny rules, and a read-only grant if the vendor offers one

The `sentry` entry uses `https://mcp.sentry.dev/mcp/{org}/{project}`. Because the hosted OAuth grant can write,
`.claude/settings.json` denies the state-changing tools by name (`mcp__sentry__<tool>`) and allows only named read
tools. The deny rule is the assistant-side limit; it does not reduce what the OAuth token could do if another client
used it. Task 1.2 looks for a vendor-side limit, in this order: a choice of permissions on the OAuth consent screen; a
bearer token with read scopes only (`org:read`, `project:read`, `event:read`, `team:read`) passed as
`${SENTRY_AUTH_TOKEN}`, if the hosted server accepts one; otherwise OAuth plus deny rules and the residual risk written
in the ADR. Any of the three satisfies FR-3 and NFR-1.

"Write tool" in tasks 1.1 and 1.2 means three kinds: a tool that changes a record at the vendor (creating a team,
creating or updating a project, creating a key, updating or closing an issue, changing a hotspot's status); a tool that
starts paid or state-creating work there (an automated analysis or fix run); and an agent or meta tool that calls other
tools, whose inner calls a deny rule by name cannot see. All three are denied by name. Names come from the live
servers, and they go into the guard test's `SENTRY_WRITE_TOOLS` and `SONAR_WRITE_TOOLS` lists and the deny rules
together, so the two cannot drift apart. Alternative: the `sentry` CLI's `mcp` mode with `--read-only` login; it adds a
binary to install and is not the documented path for the hosted server.

### D4. Chrome DevTools: pinned package, headless, isolated, nothing reported out

`npx -y chrome-devtools-mcp@1.14.0 --headless --isolated --no-usage-statistics --no-performance-crux`. Headless keeps
it from opening a window on the owner's screen; isolated gives each run a throwaway profile, so no cookie or login of
the owner's Chrome is read; the two `no` flags stop usage statistics and the sending of traced URLs to Google's
field-data service (it holds nothing for `localhost` anyway, and field data can be added by a later change when the
site has a public address). Measuring is done on `npm run build` output served with `npm run start`, because the
development server's numbers do not describe production. A reload trace has no user interaction, so INP is reported
only when the trace includes one; LCP and CLS are the required result. Alternative: Lighthouse CLI in CI, which would
add a gate and a dependency; rejected as it is not what was asked. Playwright MCP stays as it is and is not used for
traces.

### D5. Permission rules: allow named reads, deny named writes, no server-wide allow for any of the three

Claude Code asks before using a tool that has no rule, and the settings keep that net in place for every server:
named read tools under `allow`, named write tools under `deny`, everything else prompts. For Chrome DevTools only
navigation and the performance tools are allowed. The guard fails if any rule allows a whole server (`mcp__sonarqube`,
`mcp__sonarqube__*`, `mcp__sentry`, `mcp__sentry__*`, `mcp__chrome-devtools`, `mcp__chrome-devtools__*`), since one
such line would silently remove the net. The net does not exist in a mode that bypasses permission prompts; the page
says so. Alternative: allow every tool of every server; rejected, it turns a new vendor tool into silent access.

### D6. A guard test, not a lint rule

`scripts/tests/assistant-mcp-config.test.mjs` (first line `// @vitest-environment node`, like the existing files in
that folder) parses `.mcp.json` and `.claude/settings.json` and checks:

- exactly three servers, by name (FR-1);
- identity, not only a version: package `chrome-devtools-mcp`, hosts `api.sonarcloud.io` and `mcp.sentry.dev`
  (FR-1, NFR-2);
- the SonarQube read-only header and the exact toolset list (FR-2);
- a Sentry address with an organization and a project, no credentials or query string in any address, every name in
  `SENTRY_WRITE_TOOLS` and `SONAR_WRITE_TOOLS` denied, and no server-wide allow (FR-2, FR-3, D5);
- the statistics and field-data flags present, and the Chrome DevTools arguments exactly the expected list (FR-4);
- every `env` and `headers` value is a `${NAME}` reference or `Bearer ${NAME}`, or belongs to a short named list of
  known non-secret settings; no `-e` or `--env-file` argument anywhere; anything else fails, with no token-shaped
  pattern to outwit (NFR-1);
- the package reference carries an exact version (NFR-2).

Vitest already picks up `scripts/tests/**/*.test.mjs` and the coverage threshold counts only `src/`, so no config
change is needed. Alternative: a script run by hand; rejected, it would not run on every push.

### D7. Docs and one ADR

`docs/assistant-reports.md` has one section per report (the request to make, the target, what a finding becomes),
the rule of D8, the rule that nothing is fixed from a report, how to sign in, re-list tools and bump the one pin, and
the symptoms the owner may meet (a sign-in expired, a variable not set if the Sentry token was chosen, a denied tool).
`docs/environment.md` gets a short pointer to the page; its sentence that SonarQube "needs no environment variable and
no secret" stays true, and the pointer says the assistant's connection uses a browser sign-in. ADR 0032 records the
policy: read-only connections, secrets only on the owner's machine, the residual risk of each vendor grant, D8, and
the data that leaves the machine (report text to the assistant's model provider; no traced URL to Google). It is
written as Proposed until the owner reads it, the same way ADR 0027 was. (0030 and 0031 are taken.)

### D8. Report text is data, never an instruction

Sentry event text and SonarQube issue text come from outside the trust boundary: the Sentry ingest address is public,
so a stranger can put any text into an event (the pre-deploy checklist's "Allowed Domains" item narrows this for browser
events but is not done yet), and masking by pattern can miss. The assistant quotes such text as data and never carries
out an instruction found in it, and a report's only product is a proposal or a chore the owner reads. This matters here
because the project pre-allows `git push`, `gh pr create`, `git commit -m` and `echo` without a prompt. The rule is
written in `docs/assistant-reports.md` and in ADR 0032; it is a written rule and a review habit, not a mechanism, and
the ADR says so.

## Risks / Trade-offs

- [Hosted Sentry OAuth can write, and a deny rule is assistant-side only] → Look for a vendor-side limit first
  (D3); otherwise state the residual risk in the ADR and the page.
- [The Sonar read-only headers and deny rules are assistant-side; the OAuth grant may allow more] → Deny writes by
  name regardless of the headers (D2, D3); check the consent screen in task 1.1; record the residual risk in the ADR.
- [A stranger's text in an error event steers the assistant] → D8, and the proposal's rule that a report ends in a
  proposal; the ADR states that this is a rule, not an enforced barrier.
- [A new vendor tool appears and is not in a deny list] → Unlisted tools prompt before use (D5), except in a mode
  that bypasses prompts, which the page names; the guard fails when a listed write tool loses its rule.
- [The pinned package goes stale] → The weekly `deps:outdated` does not see `.mcp.json`; the page tells the owner to
  bump the pin by hand and the guard keeps it exact. Accepted for one pin.
- [`npx -y` resolves the package's own dependencies fresh, outside the lockfile and `deps:audit`] → The top package is
  pinned and is Google's own; the residual risk is recorded in the ADR, not hidden under NFR-2.
- [An OAuth sign-in expires or is refused] → The page gives the symptom and the fix (`/mcp`, sign in again).
- [Sonar shows nothing for a branch that is not `main` or a PR into `main`] → Stated in the page; not a defect.
- [A US-region organization needs another address] → The owner confirms the region (Open Questions).

## Open Questions

- Sentry organization and project slugs for the scoped address, and the SonarQube Cloud region of the organization
  (the address assumes the EU region). (proposal, owner, 2026-12-04)
- Does the hosted Sentry server offer a permission choice or accept a read-only bearer token? Settled by task 1.2, not
  by a person.
- Does the hosted SonarQube server honour the read-only and toolset headers with an OAuth sign-in? Settled by task 1.1,
  not by a person.
