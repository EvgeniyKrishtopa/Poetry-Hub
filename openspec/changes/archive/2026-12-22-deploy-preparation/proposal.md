# Proposal

## Why

The first deploy runs on Vercel Hobby and Supabase Free (owner, 2026-12-18). The regression run of `main` on
2026-12-22 found four defects that block it (`docs/pre-deploy-checklist.md`, section 0, defects 1 to 4): a photo or
illustration between 4.5 and 5 MB passes the app's check and is refused by Vercel; nothing keeps the free database
from being paused after a quiet week; with no `vercel.json` the functions run in Washington, far from the Frankfurt
database, and every branch builds a preview; with no `engines.node` Vercel builds on Node 26, not 24. This change
closes all four in the repository, before any hosted account exists.

## What Changes

- **BREAKING**: an author photo and a poem illustration are at most 4 MB (4 × 1024 × 1024 bytes) instead of 5 MB, in
  the browser, on the server and in the stored copy. The message reads «Файл должен быть не больше 4 МБ.». The
  buckets keep their 5 MiB limit as the outer ceiling.
- The Server Action request body limit drops from `6mb` to `4.5mb`, the host's figure.
- A new `vercel.json`: only `main` deploys (no preview deployments), and functions run in `fra1`.
- `package.json` gets `engines.node` `24.x`, the major of `.nvmrc`.
- A new scheduled workflow reads one public row of the hosted database four times a day with the publishable key, so
  Supabase Free sees activity. Until its two repository variables are set it reads nothing and succeeds.
- A new ADR amends ADR 0017: no preview deployments, so no preview addresses anywhere. The deploy docs
  (`docs/pre-deploy-checklist.md`, `docs/environment.md`, `docs/security-post-deploy.md`,
  `docs/business-features.md`, `docs/testing.md`) follow.

## Requirements

- FR-1: A photo and an illustration are at most 4 × 1024 × 1024 bytes; a larger one is refused in the browser and
  on the server with «Файл должен быть не больше 4 МБ.», and nothing is sent or stored.
- FR-2: Only a push to `main` creates a Vercel deployment; Vercel Functions run in `fra1` only.
- FR-3: `engines.node` is `24.x`, the major of `.nvmrc`; a drift between the two fails a test.
- FR-4: A workflow, four times a day and on manual dispatch, reads at most one public poem id with the publishable
  key; it fails on a refused, missing or late answer, succeeds without a request when not configured, and fails when
  half configured.
- NFR-1: The Server Action request body limit is `4.5mb`.
- NFR-2: The keep-alive workflow references no secret, runs with a read-only token, and sends only the publishable
  key, kept in a repository variable.

Acceptance criteria are the scenarios of the delta specs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `author-profiles`: the photo limit is 4 MB (FR-1).
- `poem-management`: the illustration limit is 4 MB (FR-1).
- `deploy-readiness`: only `main` deploys, in `fra1` (FR-2); Node 24 on the host (FR-3); the keep-alive (FR-4,
  NFR-2); the request body limit (NFR-1).

## Out of Scope

- Anything on hosted Vercel, Supabase, Google or GitHub settings: those are steps of `docs/pre-deploy-checklist.md`
  done by the owner, not code. Setting the two repository variables is one of them.
- The buckets' 5 MiB limit, resizing in the browser, and direct uploads to Storage (rejected by the owner,
  2026-12-18).
- Defects 5 to 7 of the regression run (after the deploy, or optional chore runs).
- Keeping GitHub's schedule alive: GitHub turns off a schedule in a public repository with no activity for 60 days;
  the docs say how to turn it back on, and Supabase emails a warning before it pauses a project.
- A backup in CI (rejected by the owner, 2026-12-18; the procedure is section 8 of the checklist).

## Impact

- `shared/lib/image-file`: the limit constant. `authors`, `poem-management`: the size message and tests.
  `shared/ui` tests that quote the message.
- `next.config.ts`; new `vercel.json`; `package.json` (`engines`, a `keep-alive` script).
- New `.github/workflows/keep-alive.yml` and a small Node script under `scripts/` with tests in `scripts/tests/`.
- A new ADR in `docs/decisions/`; ADR 0017's status line; the deploy docs listed above, plus the `image-file/` line
  of `docs/architecture.md` and the comment on the `scripts/tests` include in `vitest.config.mts`.
- No migration, no new dependency, no new screen: one existing error message changes its number, so no mockups are
  needed.
