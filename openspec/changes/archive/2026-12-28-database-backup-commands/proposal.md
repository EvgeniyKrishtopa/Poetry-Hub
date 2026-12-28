# Proposal

> **2026-12-28, owner:** the restore into the hosted project (FR-5, group 4) was dropped before it was built. What is said about it
> below was not built. `db:restore` takes only a backup's name and restores locally.

## Why

The site is in production since 2026-12-28 on Supabase Free, which keeps no backups. The first backup was a 19-line
command pasted into a terminal, kept outside the repository, and nobody has ever restored one. A backup nobody can
restore is not a backup. The owner asked for npm commands (2026-12-28).

## What Changes

- `npm run db:backup`: copies the hosted database and both picture buckets into a new dated folder on the owner's
  encrypted disk, checks the copy and closes the disk.
- `npm run db:restore -- --target local|hosted --backup <name>`: puts the data and pictures of one backup into the local
  or the hosted project, one target per run. For the hosted one it makes a fresh backup first and asks the owner to type
  the project's ref.
- `npm run db:list`: shows every backup on the encrypted disk, the unusable ones marked as such (owner, 2026-12-28).
- `npm run db:pull`: replaces the local data with today's hosted data: a backup, then a local restore from it.
- The local copy never holds what opens a reader's account: no session, token or second factor, and every email address
  is replaced. A hosted restore keeps addresses and second factors; everybody signs in again.
- `docs/pre-deploy-checklist.md` (section 8) and `docs/environment.md` name the commands instead of the hand steps.

## Requirements

- FR-1: `db:backup` writes a complete dated backup of the hosted project to the encrypted disk.
- FR-2: A backup that is not complete is never restored, nor offered for a restore.
- FR-3: `db:restore` acts only on a backup that is named, and only on the local stack.
- FR-4: A restore replaces the data of the target as one step: all of it, or nothing.
- FR-6: After a restore the two buckets hold the pictures that profiles and poems refer to.
- FR-7: `db:pull` replaces the local data with the hosted data of the moment.
- FR-8: A local restore starts from an empty database with the backup's structure and ends with the repository's.
- FR-9: `db:list` shows every backup on the disk and changes nothing.
- NFR-1: No command prints a password, token, email address or row.
- NFR-2: Hosted data is written only to the encrypted disk and the local stack.
- NFR-3: The commands run by hand on the owner's machine only, never in CI, and add no dependency.
- NFR-4: The local copy holds no sign-in secret and no real email address.

Acceptance criteria are the scenarios of the delta spec.

## Capabilities

### New Capabilities

- `database-backup`: backing up, restoring and pulling the hosted project's data (FR-1 to FR-9, NFR-1 to NFR-4).

### Modified Capabilities

None.

## Out of Scope

- A command that sends local data to the hosted project (owner, 2026-12-28): the local database holds the seeded
  accounts, whose shared password is in the repository. Schema changes keep going through migrations and
  `supabase db push --remote=<ref>`.
- Restoring the structure (tables, policies, functions). It comes from `supabase/migrations/`. For a lost project: create
  a new one, link it, push the migrations, then run the hosted restore.
- Settings of the hosted project (providers, hooks, captcha), Contentful content and Vercel variables: not in the
  database.
- A schedule, a backup in CI (rejected by the owner, 2026-12-18) and deleting old backups: the script lists them, the
  owner deletes.
- The backup of 2026-12-28, made by hand: it has no manifest, so the command does not restore it. The hand procedure
  stays in the checklist for it.

## Impact

- `scripts/check-hosted-config.mjs`: two small readers move to `scripts/hosted-config/local-project.mjs`.
- New `scripts/database/` with entry scripts `scripts/db-backup.mjs`, `db-restore.mjs`, `db-pull.mjs` and
  `db-list.mjs`, tests in `scripts/tests/`; four scripts in `package.json`; the comment on the `scripts/tests` include in
  `vitest.config.mts`.
- `docs/pre-deploy-checklist.md`, `docs/environment.md`, `docs/testing.md`, `docs/security-post-deploy.md` (A04-1),
  `CLAUDE.md` (Commands) and one ADR.
- No change in `src/`, no migration, no new dependency, no screen.

## Open Questions

None.
