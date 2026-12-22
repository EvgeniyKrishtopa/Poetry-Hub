# Design

## Context

See proposal.md, Why. Today:

- `IMAGE_MAX_BYTES = 5 * 1024 * 1024` (`src/shared/lib/image-file/image-file.constants.ts`) is the one limit the
  file check (`validateImageFile`, which the browser and `poem-management`'s server checks call), the author photo
  schema and the re-encoded copy (`reencodeImage`, `output-too-large`) use. The two messages `photoTooLarge` (`authors/model/author-messages.ts`) and
  `illustrationTooLarge` (`poem-management/model/poem-management-messages.ts`) spell «5 МБ» as a literal; the
  title messages already interpolate their constant (`titleTooLong`).
- `next.config.ts` sets `serverActions.bodySizeLimit: "6mb"`. Uploads travel inside Server Actions; Vercel Functions
  take request bodies up to 4.5 MB on every plan below Pro's 20 MiB. The upload flow and its "action call rejects
  (body over limit)" branch are diagrammed in `archive/2026-10-17-add-author-profiles/design.md`; the host's refusal
  of an oversized request ends in that same branch, so this change adds no new upload flow.
- No `vercel.json`, no `engines`. `.nvmrc` is `24`; CI reads it (`node-version-file: .nvmrc`).
- The hosted check already demands exactly the two production Redirect URLs (`scripts/hosted-config/compare.mjs`,
  `REDIRECT_PATHS`), so preview addresses are refused there already; ADR 0017 still says they must be allowed.
- `check:hosted` is the pattern for a tested Node script: a thin entry (`scripts/check-hosted-config.mjs`) and a
  module with injected I/O (`scripts/hosted-config/run-check.mjs`), tested in `scripts/tests/*.test.mjs`.
- The repository is public, so GitHub Actions minutes cost nothing; `deps-outdated.yml` is the only scheduled
  workflow and references no secret.

## Goals / Non-Goals

**Goals:** close defects 1 to 4 with repository changes only; every outcome of the keep-alive tested before merge.

**Non-Goals:** checking the real Vercel or Supabase behaviour (no hosted project exists; those are checklist steps);
a client library in the keep-alive; keeping GitHub's own schedule from being turned off.

## Decisions

### D1. One number for the upload limit
`image-file.constants.ts` gets `IMAGE_MAX_MEGABYTES = 4`, and `IMAGE_MAX_BYTES` becomes
`IMAGE_MAX_MEGABYTES * 1024 * 1024`. Both messages interpolate `IMAGE_MAX_MEGABYTES`, as `titleTooLong` does with
its limit. The re-encoded copy keeps the same cap, so every stored image is within the limit the reader is told.
Alternatives: a «4 МБ» literal in each message (rejected: three places to keep in step for one number); a separate
5 MiB cap for the re-encoded copy, equal to the buckets (rejected: a stored image larger than the message says, and a
second constant with no gain for a reader).

### D2. Server Action body limit `4.5mb`
Next reads it as 4.5 × 1024 × 1024 bytes. The largest legitimate request is a 4 MiB file plus the poem's other
fields (a text of at most 10 000 code points is at most 40 KB in UTF-8) and the multipart framing (Next's docs:
10 to 20 KB), well under it. The limit applies to every Server Action, anonymous ones included
(`docs/security-post-deploy.md`, A02-5), so lower is better there too. Alternatives: `5mb` by the old rule "file
limit plus 1 MB" (rejected: a local build would accept what Vercel refuses); a tighter `4.2mb` (rejected: little
room for framing with no gain). The value stays a literal in `next.config.ts` with its comment, as today. The file
limit and this literal are two places for one budget, so `src/tests/next-config.test.ts` also checks that
`IMAGE_MAX_BYTES` plus a named form budget (64 KiB for the other fields and the framing) is at most 4 500 000 bytes,
the decimal reading of the host's 4.5 MB, and at most the body limit: raising the file limit later fails a test
instead of bringing defect 1 back. This follows the parity checks of `scripts/hosted-config/compare.mjs`. The test
holds the body limit's bytes as a named constant, `4.5 * 1024 * 1024`, next to its case that the config says
`"4.5mb"`; no parser is written, and Next's own `bytes` package is not imported (knip would report it as unlisted).

### D3. `vercel.json`
```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "regions": ["fra1"],
  "git": { "deploymentEnabled": { "main": true, "**": false } }
}
```
Vercel deploys a branch when at least one matching rule is `true`, so `main` deploys and nothing else does. The
pattern is `**`, not `*`: minimatch's `*` stops at `/`, and this repository's branches are `feature/…`, `chore/…`.
Hobby allows one region. Alternatives: an Ignored Build Step (`ignoreCommand` on `VERCEL_ENV`; rejected: Vercel
still creates a cancelled deployment per push, counted toward the plan's limits); the dashboard switch only
(rejected: the owner wants it in the repository, reviewable); `deploymentEnabled: false` (rejected: turns `main`
off too).

### D4. `engines.node` `24.x`
Vercel maps `24.x` to the latest 24 and overrides its dashboard setting. `>=24` is rejected: Vercel maps it to the
latest major, 26. A unit test reads `.nvmrc` and `package.json` and fails when `engines.node` is not
`<nvmrc major>.x`. npm only warns on another major locally (no `engine-strict`), and CI already uses `.nvmrc`.

### D5. Keep-alive: a small tested Node script, run by a thin workflow
`scripts/keep-alive/ping.mjs` exports `pingDatabase({ env, fetchApi })`, which returns `{ ok: true, lines }` or
`{ ok: false, lines }`. `scripts/keep-alive.mjs` is the entry: it passes `process.env` and `fetch`, prints the lines
and sets the exit code, like `check-hosted-config.mjs`; `package.json` runs it as `npm run keep-alive`. The read is
`GET new URL("/rest/v1/poems?select=id&limit=1", SUPABASE_URL)` (a trailing slash in the variable cannot double the
path) with the header `apikey: <publishable key>` only (Supabase: new keys go in `apikey`, never as a bearer
token), `redirect: "manual"` and `AbortSignal.timeout(30 s)`. Node's `fetch` follows redirects by default, so a
mistyped address that redirects to some page answering 200 would turn the run green with no database query;
`manual` hands the 3xx itself back, and it fails like any other status. The body is never read or printed.
Outcomes, as FR-4 lists them: 2xx with a JSON content type → ok; a 2xx that is not JSON → fail, "status <n> but the
answer is not JSON" (a mistyped address that lands on a site answering 200 to any path must not turn the run green);
another status, 3xx included → fail, "status <n>"; `TimeoutError` → fail,
"no answer within 30 s"; any other error → fail, "network error (<error name>[, <cause code>])", the cause's code
only when it is a plain upper-case code such as `ENOTFOUND`, never its message; neither variable → ok, one
`::notice::` line; one variable → fail, naming the other; an address `new URL` cannot parse (no scheme, say) →
fail before any request, "SUPABASE_URL is not a valid address", so it is not reported as a network error; a key that is not `sb_publishable_`
followed by printable ASCII → fail before any request, "SUPABASE_PUBLISHABLE_KEY is not a publishable key": GitHub
shows the variable in a public log, so a secret key put there by mistake must not go green and stay published, and a
character a header cannot hold would otherwise read as a network error. A variable
counts as set only when its trimmed value is not empty: `${{ vars.X }}` of a variable that does not exist is an empty string, so the workflow always passes both
names. `poems` is read because the anonymous role may read its
`id` column under RLS, and an empty table still runs a database query.

Alternatives: a `curl` line in the workflow (rejected: logic that lives only in a workflow breaks `ci-pipeline`
NFR-3, and its outcomes could only be checked by hand, and only once
the file is on `main`, since a workflow can be dispatched only from the default branch); `supabase-js` (rejected:
`npm ci` on every run for one GET); `/auth/v1/health` (rejected: not a database query, which is what Supabase
counts).

```mermaid
sequenceDiagram
    participant GH as GitHub Actions (schedule or dispatch)
    participant S as scripts/keep-alive.mjs
    participant SB as Supabase REST (hosted)
    GH->>S: npm run keep-alive (vars.SUPABASE_URL, vars.SUPABASE_PUBLISHABLE_KEY)
    alt neither variable set
        S-->>GH: ::notice:: not configured, exit 0
    else one variable set
        S-->>GH: names the missing one, exit 1
    else the address is not valid, or the key is not a publishable key
        S-->>GH: names the variable, no request, exit 1
    else both set
        S->>SB: GET /rest/v1/poems?select=id&limit=1, apikey header, redirects not followed, 30 s timeout
        alt 2xx with a JSON content type
            SB-->>S: [] or one id
            S-->>GH: status 200, exit 0
        else 3xx, 4xx or 5xx, a 2xx that is not JSON, timeout or network error
            SB-->>S: status, or nothing
            S-->>GH: status or error kind, no body, exit 1
        end
    end
```

### D6. The workflow
`.github/workflows/keep-alive.yml`: `schedule: cron "17 */6 * * *"` (00:17, 06:17, 12:17, 18:17 UTC) and
`workflow_dispatch`; `permissions: contents: read`; one job, `timeout-minutes: 10`: checkout and setup-node from
`.nvmrc` at the same action SHAs as `ci.yml`, then `npm run keep-alive` with the two inputs from `vars.`. This keeps
the accepted `ci-pipeline` rules for every workflow: a read-only token and no secret (NFR-1), Node from the version
file and pinned actions (NFR-2; there is no install to take from the lockfile), every `run:` step an `npm run`
script a developer can run locally (NFR-3), and a 10-minute job limit (NFR-5). No `npm ci`: the script uses Node
built-ins only, and `npm run` needs no installed packages. Four runs because Supabase's guide says "a few user requests to the
database each day" keep a project from pausing, and GitHub may delay or drop scheduled runs at busy times (the start
of an hour, hence :17); a dropped run leaves three. The owner's pick of 2026-12-18 was "a daily ping"; on 2026-12-22
the owner confirmed four runs a day, Supabase's wording, at no cost in a public repository. The two inputs are repository
variables, not secrets: the key is the one every page already sends to browsers, and NFR-2 rules out secrets (the script refuses any key that is not a publishable one, D5). GitHub
shows a step's `vars.` values in its public log; that exposes nothing the live site does not.

### D7. Not configured is a notice, half configured is a failure
The workflow reaches `main` before the hosted project exists. A run failing four times a day until then would teach
the owner to ignore its failures. The checklist closes the gap: in section 3 of `docs/pre-deploy-checklist.md`,
right after the migration push, set both variables and run the workflow by hand, seeing "status 200" and not the
notice; section 7 then checks that the first day's scheduled runs are green. Section 3, not the deploy day, because
the free project's quiet week starts when it is created, not when the site goes live (owner, 2026-12-22). One variable without the other
is a mistake, so it fails.

### D8. ADR 0037 amends ADR 0017
A new ADR, "Only `main` deploys, in Frankfurt", records D3 and its reasons; 0017's status line gets "Amended by 0037"
and its body stays, as with the earlier amended records (0005, 0029). It drops 0017's preview deployments, the
preview Redirect URLs and the Preview and Development variable sets, and notes that ADR 0019's remark on preview
deployments no longer applies (ADR bodies stay as written). No code follows: the hosted check already demands the
two production Redirect URLs only.

## Risks / Trade-offs

- [GitHub turns off a schedule in a public repository after 60 days with no activity] → `docs/environment.md` and
  the checklist's post-deploy section say how to turn it back on; Supabase emails a warning before it pauses a
  project, and a paused project is restored from the dashboard.
- [Supabase does not publish its threshold; four reads a day might not be enough] → visitors add activity too; if
  Supabase sends a pause warning, raise the count (one cron line).
- [Vercel's 4.5 MB may be decimal, Next's `4.5mb` is 4 718 592 bytes] → only a request that bypasses the browser
  check can fall between them, and Vercel refuses it.
- [A file just under 4 MiB whose re-encoded copy is larger is refused with the size message] → as today at 5 MiB.
- [The workflow can be dispatched only from `main`] → every outcome is unit-tested, and the script runs by hand
  against the local stack before the PR; the first dispatch on GitHub is a post-merge check.
- [The keep-alive's project address and key show in public run logs] → both are public on the live site already.

## Migration Plan

No database change. The buckets keep 5 MiB, so stored images between 4 and 5 MiB (local test data only) stay
readable; an edit that keeps an illustration does not re-check it. The owner's steps follow the merge, in
`docs/pre-deploy-checklist.md`: create the Vercel project after this change is in `main`, set the two repository
variables once the hosted project exists, run the workflow by hand. Rollback: revert the commits; nothing stored
depends on them.
