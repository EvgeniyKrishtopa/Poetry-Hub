# 0031. The review-gates document is loaded on demand

## Status

Accepted (2026-12-01)

## Context

`CLAUDE.md` `@`-imported `.claude/docs/review-gates.md`, so about 2400 tokens of it entered every session, including
sessions that only answer a question about the code. The harness skills that need the gates, such as
`opsx-apply-git`, read the file themselves. The `@`-import is what the harness plugin's `CLAUDE.md` template writes,
and its budget notes treat turning it into a plain reference as the plugin's decision, not a project's.

## Decision

`CLAUDE.md` names `.claude/docs/review-gates.md` without `@`, says to read it before implementing, reviewing or
calling a change done, and keeps one rule inline: no refactor before the change as a whole is green. Do not restore
the `@` when running or upgrading the harness setup.

## Alternatives Considered

- Keep the `@`-import: the gates are always in view, at the cost of the context in every session.
- Shorten the document: it is harness-generated, so an upgrade would bring the text back.
- Remove the reference altogether: a session without a harness skill would not know the gates exist.

## Consequences

- Every session is about 2400 tokens lighter.
- A session that runs no harness skill may not recall the gates or the Definition of Done until it opens the file.
- A full re-run of `init-harness` may write the `@` back; this record is the reason to undo that.
