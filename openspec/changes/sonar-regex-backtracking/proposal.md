## Why

SonarQube Cloud reports six open findings of rule S8786 ("simplify this regular expression, it has super-linear
performance due to backtracking") on `main`, read on 2026-12-02. Three sit in the masking of error messages, which
handles text a stranger can influence (ADR 0029), one in the cleaning of an error event's addresses, one in the
check of the sender address, and one in the toolbar's stanza separator. Each can be rewritten so that its work grows
in step with the input, with the same result for every input. They are the largest open group of findings, the next
step of the triage that `assistant-mcp-reports` made possible, and the only group that touches code handling
untrusted text.

## What Changes

- `src/shared/lib/error-reporting/mask-error-message.ts`: the pattern that finds the last word of a cut input
  (`/\S*$/`) is replaced by a small scan from the end; the query-parameter mask matches a `?` or `#` token with an
  optional `=` part and a private replacer masks only the tokens that hold `=`; the `«…»` mask becomes `«[^»]*»?`.
  All three keep their results.
- `src/shared/lib/error-reporting/scrub-error-event.ts`: `stripQuery` cuts at the first `?` or `#` with a search and a
  slice instead of a pattern anchored at the end.
- `src/shared/lib/email/email.constants.ts`: `EMAIL_FROM_PATTERN` stays an exported regular expression, with the host
  part rewritten as `[^\s<>@][^\s<>@.]*\.[^\s<>@]+` so its parts no longer overlap on `.`. It accepts and rejects
  exactly the same senders as before, including hosts with an empty label, which the old pattern accepted.
- `src/shared/lib/markdown/markdown-format.ts`: the removal of trailing blank lines in `insertSeparator` becomes a
  small named function that scans back from the cursor.
- New tests, written first: edge and long adversarial inputs for each path, and a comparison with the old patterns
  kept in the test file as reference, so "same result" is checked and not assumed.
- No exported name, type or signature changes. No change to SonarQube settings, to a finding's status or to ADR 0027.

Requirements:

- **FR-1** A cut input drops its last word exactly as before, and the work grows in step with the input.
- **FR-2** The query-parameter mask and the `«…»` mask replace the same spans as before.
- **FR-3** An error event's addresses lose the same query and fragment as before.
- **FR-4** The sender check accepts and rejects exactly the same senders as before.
- **FR-5** The stanza separator produces the same text and cursor as before.
- **FR-6** The sender check and the stanza separator, whose old patterns were quadratic on a crafted input of 100 000
  characters, return within a bounded time on it; the other paths have a regression guard only (design D5).
- **NFR-1** Masking stays a trust boundary (ADR 0029): every existing test of masking, scrubbing, the sender check and
  the separator stays green and unchanged.
- **NFR-2** Exported names, types and signatures are unchanged.
- **NFR-3** Nothing in this change alters a SonarQube finding's status or makes a SonarQube result a required check
  (ADR 0027 stays report-only); the effect is read from the next analysis.

### Acceptance criteria

- **FR-1** — Given an input longer than 5000 characters whose cut lands at each position inside a word, a run of
  whitespace, or any piece of data a later mask recognises (an email address, an id or token, an IPv4 or IPv6
  address, a query parameter, a quotation), when the message is masked, then the output equals the old
  `maskErrorMessage`'s output.
- **FR-2** — Given messages with `?a=b`, `#a=b`, several `=`, `?` or `#` without `=`, and with an unclosed `«`, when
  they are masked, then the output equals the old `maskErrorMessage`'s output for every one of them.
- **FR-3** — Given addresses with a query, a fragment, both, one inside the other, or neither, when they are cleaned,
  then the output equals the old pattern's output.
- **FR-4** — Given the senders of the existing tests plus `name@host.tld`, `Display Name <name@host.tld>`, a
  line break, extra `@`, and hosts with an empty label, when `readEmailConfig` reads them, then each is accepted or
  rejected exactly as the old `EMAIL_FROM_PATTERN` does.
- **FR-5** — Given text with trailing blank lines, spaces and tabs before the cursor, when the separator is applied,
  then the text and cursor equal the old result for every one of them.
- **FR-6** — Given a sender `a@b` followed by `.b` repeated up to 100 000 characters and a trailing space, and a text
  of 100 000 line breaks followed by one letter before the cursor, when `readEmailConfig` and the
  separator run on them, then each returns within 250 ms.
- **NFR-1** — Given the existing tests of the four modules before this change, when `npm run test:coverage` runs after it, then every
  one of them passes without being edited.
- **NFR-2** — Given the changed files, when `npm run typecheck` and `npm run knip` run, then both pass and no
  exported name is added or removed.
- **NFR-3** — Given the pull request into `main`, when its SonarQube analysis is read, then it lists none of the six
  S8786 findings in the four source files (`mask-error-message.ts`, `scrub-error-event.ts`, `email.constants.ts`,
  `markdown-format.ts`); a finding in a `tests/` file (a copied reference pattern is possible) is reported to the
  owner; a finding anywhere else is a follow-up; and the change contains no step that changes a finding's status.

## Capabilities

### New Capabilities
- `linear-time-patterns`: the text-handling paths named above give the same results as before and take time that
  grows in step with the input.

### Modified Capabilities

None. No existing capability's requirement changes: the behaviour of masking, scrubbing, the sender check and the
separator stays exactly as it is.

## Impact

- Code: four source files under `src/shared/lib/` (`error-reporting/`, `email/`, `markdown/`) and their `tests/`
  folders. No route, schema, dependency or configuration change.
- Out of scope: S4036 in `scripts/deps-audit.mjs` (the owner marks it Accepted in SonarQube), S9379 (`autoFocus` in
  `ImagePicker` and `MarkdownEditor`) and S6853 (`GroundChoiceDialog`), which are a later change.
- Risk: masking is the only privacy barrier between a reader's text and the error tracker; a rewrite that changes one
  match leaks or over-masks. The comparison tests against the old code exist to catch that.
- Not done here, and optional later: rejecting senders with an empty host label (`a@b..c`, `a@.b.c`, `a@b.c.`). The old
  pattern accepts all three; this change keeps that.
