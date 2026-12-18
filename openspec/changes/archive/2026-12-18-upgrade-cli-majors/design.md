# Design

## Context

See proposal.md - Why. The `supabase` CLI is used by the local workflow, the deploy docs and one script
(`scripts/hosted-config/list-migrations.mjs`). CI does not run it. OpenSpec stays on 1.x: the harness plugin
(0.12.0) drives its CLI and skills, so its upgrade belongs to a plugin update.

## Goals / Non-Goals

**Goals:** the Supabase CLI current, no hosted command silently acting locally.

**Non-Goals:** changing what the hosted check compares; changing the harness plugin.

## Decisions

### D1. One change, one task group

The Supabase CLI bump is a single group, one commit that can be reverted alone.

### D2. The hosted check passes `--remote=<ref>`

The ref is named in the arguments, not inferred. `SUPABASE_PROJECT_ID` stays in the child environment: it marks
that project as the linked one, which CLI 3 requires before it sends `SUPABASE_DB_PASSWORD`. Rejected: bare
`--remote` (project taken from the environment or link file), and keeping deprecated `--linked`. The script's
error message and the debug command in `docs/environment.md` name the ref too (it is not a secret), and the
three comments describing the CLI 2 mechanism are rewritten.

```mermaid
sequenceDiagram
    participant S as check:hosted
    participant C as supabase CLI
    participant H as hosted Postgres
    S->>S: compare linked ref with SUPABASE_PROJECT_REF
    alt not the named project
        S-->>S: fail, compare nothing
    else same project
        S->>C: migration list --remote=<ref> (stdin ignored)
        C->>H: read migration history
        alt CLI exits non-zero, including on a prompt
            C-->>S: non-zero, ReadError
        else output not parseable
            C-->>S: "migration list: could not be read"
        else success
            H-->>C: versions
            C-->>S: JSON with a migrations array
        end
    end
```

### D3. Docs say `--remote=<ref>` for every hosted command

The same rule as D2: the ref just linked is named in the command. With bare `--remote`, an env file naming
another project would pick the target of a hand-typed `db push`, with the `Target:` line as the only guard.
Current instructions only: `docs/environment.md`, `docs/pre-deploy-checklist.md`, the open `db push` step and
the open entry 11.3 (`migration list`) in `docs/deferred.md`, the `seed.sql` comment. Warnings and prose about hosted commands (`db push --include-seed`, "schema changes go
through `db push` only", never reset a hosted database) name `--remote` too; the reset warnings name both
`--remote` forms and keep the old flags, which still work. Applied migrations, archived changes, ADRs and past reviews are
history and stay unchanged, and so do the living specs under `openspec/specs/` (`skip_specs`).

### D4. OpenSpec is held to its current major

OpenSpec 2 removes the `/opsx:*` commands and moves the skills, and the harness plugin depends on both. That
upgrade is done when the plugin is updated, not inside this project. `.ncurc.cjs` holds `@fission-ai/openspec`
with the reason, so `deps:outdated` does not fail on it. The `cross-spawn` override and its `docs/deferred.md`
entry stay: 1.x still pins 7.0.6.

### D5. The owner runs the install commands

The project's auto-mode rules deny `npm install` to the agent. The owner runs it with `!`; the agent does not
work around the rule with another command.

## Risks / Trade-offs

- [A person types `db push` from memory and pushes to the local database] → the CLI prints `Target: …`;
  docs name `--remote`. It fails safe: nothing hosted changes, and `npm run check:hosted` reports the gap.
- [CLI 3 reads `SUPABASE_*` variables from project env files over `config.toml`] → FR-3 verification on the local
  stack; the agent does not open env files.
- [Supabase 3 is young] → revert the group's commit and reinstall.

- [CLI 3 sends `SUPABASE_DB_PASSWORD` only to the linked project; no local check covers it] → first seen at the
  deferred hosted run; noted in `docs/deferred.md` 11.3.

## Migration Plan

No app deploy step. After merging, run `npm install`, and `npx supabase stop` before the first start on CLI 3
(`project_id` is set, so container and volume names do not change). Rollback: revert the commit, `npm install`.
