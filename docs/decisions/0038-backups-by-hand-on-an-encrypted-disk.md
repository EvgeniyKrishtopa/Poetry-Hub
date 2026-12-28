# 0038. Backups are made by hand, on an encrypted disk

## Status

Accepted (owner, 2026-12-28).

## Context

Supabase Free keeps no backups. A dump holds readers' addresses, sessions and the admin's second factor.

## Decision

1. `npm run db:backup` copies the hosted data onto an encrypted disk image on the owner's machine. Never in CI.
2. `db:restore` and `db:pull` write to the local stack only, with made-up addresses and no session or second factor.
3. No command writes to the hosted project. A lost project is brought back by hand into a new one
   (`docs/pre-deploy-checklist.md`, section 8).

## Consequences

- A typing mistake cannot change production.
- Nobody has tried the way back to a hosted project yet, and it takes manual steps.
- A dump passes through Docker's log for a few seconds before the container is deleted.
- The hashes of banned addresses (A04-1) are in the backups. Accepted while these stay on the encrypted disk.

## Alternatives Considered

- **A command that restores into the hosted project.** Dropped: large, dangerous, and never rehearsed.
- **A scheduled backup in CI.** Rejected on 2026-12-18: the password and the dumps would live at GitHub.
