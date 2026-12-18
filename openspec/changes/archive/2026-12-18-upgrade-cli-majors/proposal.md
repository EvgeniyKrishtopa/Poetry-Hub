# Proposal

## Why

`npm run deps:outdated` fails on a new major of the `supabase` CLI (2.122.1 → 3.6.0), and it changes how we work,
not only a version number. The runtime SDKs (`@supabase/supabase-js`, `@supabase/ssr`) are already current.

`@fission-ai/openspec` 1.17.0 → 2.4.1 is also reported, but it is upgraded together with the harness plugin, not
inside this project: the plugin drives OpenSpec's CLI and skills. Until then it is held to its current major.

## What Changes

- Upgrade the `supabase` CLI to 3.x.
  - **BREAKING**: `db push` and `migration list` without a target now act on the local stack. A documented
    deploy step run as written would leave the hosted database unchanged.
  - **BREAKING**: `--linked` is deprecated in favour of `--remote`; hosted changes ask for confirmation, default No.
- Hold `@fission-ai/openspec` to its current major in `.ncurc.cjs`, with the reason, so `deps:outdated` stays green.
  The temporary `cross-spawn` override stays with it.

Out of scope: application code, database schema, SDK versions, the held majors in `.ncurc.cjs`, the experimental
Supabase local stack, and the OpenSpec upgrade with its `cross-spawn` override removal (done on a harness plugin update).

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. The hosted config check (`deploy-readiness`) keeps the same observable behavior. Tooling and docs only, so
the change sets `skip_specs: true`.

## Requirements

- **FR-1** The hosted config check reads the migration list of the named hosted project with the upgraded CLI.
  - Given an env file naming another project, when the check runs, then the list is read from the named project.
  - Given the upgraded CLI, when the check builds its command, then it passes the named ref as an explicit remote
    target and no deprecated flag.
- **FR-2** Every current instruction that changes or reads the hosted database names the remote target.
  - Given a deploy doc with a hosted `db push` or `migration list`, when a person copies the command, then it
    acts on the hosted project named in the command.
- **FR-3** The local database workflow works with the upgraded CLI.
  - Given the existing `supabase/config.toml`, when the stack is started, reset and tested, then start and reset
    succeed and the test run completes: on a freshly reset database each pgTAP test passes or fails the same way as on the old
    CLI. A failure present on both does not block the change and is recorded as a risk.
- **FR-4** `@fission-ai/openspec` is held to its current major, with the reason recorded.
  - Given the held package, when `npm run deps:outdated` runs, then it does not name `@fission-ai/openspec` for a major.
- **NFR-1** `npm run deps:outdated` no longer reports the two upgraded packages, and all six CI checks stay green.
  - Given the finished change, when the checks run, then each exits zero and `deps:outdated` names neither.
    Any other release or advisory that appears meanwhile goes to a separate chore run, merged first if it turns a
    CI check red.

## Impact

`package.json`, `package-lock.json`, `scripts/hosted-config/`, `scripts/tests/`, `docs/environment.md`,
`docs/pre-deploy-checklist.md`, `docs/security-post-deploy.md`, `docs/deferred.md`, `supabase/seed.sql` (comment), `.ncurc.cjs`.
