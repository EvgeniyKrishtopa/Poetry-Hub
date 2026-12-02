## Context

SonarQube rule S8786 flags a regular expression whose matching work can grow faster than its input, because two parts
of it can match the same characters and the engine tries every split. Six findings are open on `main`:

| # | Place | Pattern | Why it is slow |
|---|---|---|---|
| 1 | `mask-error-message.ts:11` | `/\S*$/` | Quadratic on a long word followed by whitespace: each start position scans to the word's end and fails at `$` (measured: 51 ms at 10 000 characters, 190 ms at 20 000). |
| 2 | `mask-error-message.ts:16` | `/[?#][^\s"'«»)]*=[^\s"'«»)]*/g` | Quadratic on a run of `?` or `#` with no `=`: each mark rescans its token to the end and fails (measured: 53 ms at 10 000, 207 ms at 20 000 in the first rewrite I tried). |
| 3 | `mask-error-message.ts:26` | `/«[^»]*(?:»\|$)/g` | Not slow in practice: once it starts it cannot fail. Flagged for its shape. |
| 4 | `scrub-error-event.ts:13` | `/[?#][\s\S]*$/` | Not slow in practice: already linear on every input. Flagged for its shape. |
| 5 | `email.constants.ts:33` | `EMAIL_FROM_PATTERN` | The host's `[^\s<>@]+\.[^\s<>@]+` has both sides matching `.`; `a@b` followed by `.b` repeated and a trailing space takes 376 ms at 40 000 characters (2.6 to 5.1 s at 100 000). |
| 6 | `markdown-format.ts:84` | `/(?:\n[ \t]*)*$/` | A repeated group anchored at the end, retried at each line break; a run of line breaks followed by one letter takes 3.3 s at 40 000 characters (about 20 s at 100 000); line breaks alternating with letters are fast. |

The timings are from the architecture review of this design, run on the engine the app uses.

Where each runs, and what bounds it today:

- Findings 1 to 3: `maskErrorMessage` in the browser and on the server. The input is cut to 5000 characters first,
  which bounds the cost, but the text is what a stranger can shape (the error tracker's address is public, ADR 0029).
- Finding 4: `scrubErrorEvent`, every address of an event, with no length limit.
- Finding 5: `readEmailConfig`, on the operator's `EMAIL_FROM`, read on each call.
- Finding 6: `insertSeparator`, on the whole text before the cursor of a poem being edited, with no limit.

Constraints: masking is a trust boundary; a rewrite that changes one match leaks reader text or hides too much. Existing
tests of the four modules exist and must stay green and unedited. The project rules apply: one step per line, named
constants, tests in each module's `tests/` folder, no `implements` markers in production code.

## Goals / Non-Goals

**Goals:**
- The six patterns no longer have overlapping parts, so the work grows in step with the input.
- The same output for the same input, proved by comparison with the old code on generated and crafted inputs.

**Non-Goals:**
- Changing what is masked or which senders are valid.
- The other open findings (S4036, S9379, S6853).
- A timing benchmark in CI, or a regular-expression linter rule.
- Setting a finding's status in SonarQube (ADR 0027, FR-6 of `assistant-mcp-reports`).

## Decisions

### D1. Replace the patterns that only look for a position by a search or a scan

Findings 1, 4 and 6 do not need a pattern to say where the end part begins.

- Finding 1: a named function `dropLastWord(text)` walks back from the end while the character is not whitespace and
  returns the text up to there. The whitespace test is `/\s/.test(character)` on one character at a time, so the set
  is the same as `\s` in the old pattern. Cost: one pass over the trailing word.
- Finding 4: `stripQuery` finds the first `?` or `#` with `url.search(QUERY_OR_FRAGMENT_START)` and returns the text
  before it, or the address unchanged when the search answers `-1`. `QUERY_OR_FRAGMENT_START` is `/[?#]/`, a named
  constant that keeps the existing comment on why (a token in an `/auth/confirm` link). The old pattern was already
  linear; this is for the rule's shape and for readability, and the test for it is a regression guard.
- Finding 6: a named function `trimTrailingBlankLines(text)` repeats: step back over spaces and tabs, and if the
  character before is a line break, drop it and go on; otherwise stop. This removes the longest suffix of groups
  `\n[ \t]*`, as the old pattern did, and leaves trailing spaces that no line break precedes.

Alternatives: keep a pattern and cap the input (rejected: moves the bound, does not remove the overlap, and the
separator and the address have no natural cap); a third-party safe-regex engine such as RE2 (rejected: a new
dependency for six lines, and laziness ladder rung 4 is not met).

### D2. Remove the overlap in the patterns that must stay patterns

- Finding 2: the slow case is the start position, not the `=`: on a run of `?` with no `=`, every `?` rescans its token and
  fails. Excluding `=` from the first class alone does not remove that (the architecture review measured the same time).
  The pattern becomes `/[?#][^\s"'«»)=]*(?:=[^\s"'«»)]*)?/g`: the `=` part is optional, so a token is read once whether or
  not it has an `=`. A private replacer function masks a match only when it contains `=` and returns it unchanged
  otherwise, which is what the old pattern did by not matching. `String.replace` has no overload for a value that is
  a string or a function, so the type of `MASKS` stays as it is and this mask runs as its own first step, before the
  loop over `MASKS`: the order, which the comment on `MASKS` explains, does not change.
- Finding 3: `/«[^»]*»?/g`. The old alternative `(?:»|$)` always succeeded, because `[^»]*` stops only at `»` or at the
  end, so an optional `»` matches the same span. Matches never overlap, so a run of `«` with no `»` is read once.

Each is checked by the comparison test of D4, because "the same result" is the claim that a leak would break.

### D3. The sender pattern keeps exactly what it accepts

The old host `[^\s<>@]+\.[^\s<>@]+` accepts any run of allowed characters with a dot that has a character on each side,
so `a@b..c`, `a@.b.c` and `a@b.c.` all pass. An exact, linear form anchors at the first interior dot:
`[^\s<>@][^\s<>@.]*\.[^\s<>@]+`, used in both branches of `EMAIL_FROM_PATTERN`. The architecture review compared it with
the old pattern on 6 725 601 strings (every string up to length 8 over `a . @ < >`, a space and a line break) with no
difference, and it took 0.3 ms on 100 000 characters with a failing tail. It has no nested quantifier. The exported
name and type stay (`RegExp`), so `readEmailConfig` does not change.

Alternative (rejected): `[^\s<>@.]+(?:\.[^\s<>@.]+)+`, which rejects empty labels. It would be a behaviour change that
nobody asked for in a "no behaviour change" chore, and it has a nested quantifier a shape-based detector may flag.
Rejecting empty labels stays possible as a separate, optional tightening (noted in the proposal's Impact).

### D4. Tests first, with the old code as the reference

New tests go in new files, so the existing test files stay unedited (NFR-1); the new files are named in the tasks. For
each rewritten path the test keeps the old code as a reference and runs both on a list of crafted inputs plus
generated strings, asserting equal output.

- Masking: the reference is the whole old `maskErrorMessage`, copied verbatim (the cut, all eight masks and the final
  slice), because the new patterns and the new helper stay private (NFR-2) and so the only thing two runs can be
  compared through is the public function. Inputs of 5000 characters or less never reach the cut, so a second kind of
  message is preceded by a filler that the masks collapse to a short text (Russian words with spaces between them
  become one `[text]`; words, because the old cut pattern is quadratic on one 5000-character word),
  so that the 5000-character cut lands at every position inside the string while the part of the output that is compared,
  the first 500 characters, is made of the string's own masked text and not of the filler. The alphabet has
  `?`, `#`, `=`, `«`, `»`, `"`, a letter, a digit, `@`, `.`, a space, a tab and a line break, so the whitespace set
  of `\s` is exercised and not only the space.
- Address cleaning, sender check and separator: the reference is the old pattern in a named constant, wrapped in a copy of
  the private logic around it (for the address cleaning the loop over frames and the request address, compared through
  `scrubErrorEvent`; for the separator the `after` trim, the choice of separator block and the cursor, compared through
  `applyFormat`; for the sender check the pattern itself, through `readEmailConfig`); the alphabets are
  the characters each pattern cares about (for the separator `\n`, a space, a tab, `\r` and a letter).
- The generator loops over all strings up to a small length in the alphabet, which is deterministic and needs no seed:
  length 6 for masking without a cut (13 symbols, about 5 million strings, a few seconds), length 3 for masking with
  the cut at every position (each such message is 5000 characters and costs about 80 µs a run in each implementation,
  so length 4 would take about half a minute), and 8 for the sender. The cuts inside longer pieces of data (an email
  address, an id, a token, an address, a parameter, a quotation) are listed by hand.

The old code lives only in tests; production code has none of it. Alternative: a property-testing library (rejected: a
new dependency for what a bounded loop does).

### D5. The time bound is real only where the old code was slow

A regex runs synchronously, so a test runner's timeout cannot stop it and the test only fails after the old code has
finished. The bound is therefore placed where the old patterns were measurably quadratic and uncapped:

- The sender check: `a@b` followed by `.b` repeated and a trailing space, 100 000 characters. Old 2.6 to 5.1 s, new under
  1 ms; the limit is 250 ms, because the old pattern could pass under 2 s on a fast machine.
- The separator: 100 000 line breaks followed by one letter before the cursor. Old about 20 s (3.3 s at 40 000, measured), new a few ms; limit 250 ms. Line breaks alternating with letters are not slow on the old code and must not be used.

For the masks the input is cut to 5000 characters first, so the masks never see more; their claim rests on the
comparison of D4 and the SonarQube read of D6. The address cleaning's old pattern was already linear, so its test is a
regression guard. The guards for the masks and the address cleaning call the public function on a 100 000-character
input and expect an answer in 2 seconds. Every path is tested through its public function; no helper is exported
only for a test. The tests-first run against the old code hangs for the old time (about 20 s for the separator), so it
is run once on purpose, outside watch mode.

### D6. Verify with SonarQube's analysis of the pull request

The change cannot set a finding's status. A group's pull request into its parent branch is not analysed on the free plan,
so group 4 does not wait for SonarQube: its task 4.2 goes to `docs/deferred.md` as open (owner decision, 2026-12-02) and
is closed after the pull request into `main` is opened. Then its analysis is read through the
MCP connection (`list_pull_requests`, then `search_sonar_issues_in_projects` with the pull request key). Every S8786
finding on the pull request is read, not only the six: the old patterns copied into the new test files may be flagged
too if the rule applies to test code (`.sonarcloud.properties` analyses `tests/` as test code). A hit inside a `tests/`
file is expected, is reported to the owner and is not counted against NFR-3; a hit in one of the four source files is a
failure. This is a read, so `assistant-reports.md` stays true; ADR 0027 is still Proposed, and the read-only wording of
the change does not depend on it being accepted.

## Risks / Trade-offs

- [A rewrite changes one match and leaks reader text or over-masks] → comparison with the whole old `maskErrorMessage`
  on all generated strings with the cut landing at every position, plus crafted inputs; existing tests unedited; the
  masking group is classified judgement-heavy and reviewed on its own.
- [An off-by-one in the cut keeps the last character of a half value] → the padded comparison of D4 covers every cut
  position, with tab and line break in the alphabet.
- [A timing test is flaky on a slow machine] → the limit is 250 ms against a gap of seconds, and the old code would
  not pass it.
- [Sonar still flags a rewritten pattern, or the copied reference patterns] → read after the pull request into `main` (D6); a remaining finding
  becomes a follow-up, not a reason to contort the code.
- [The cap hides the benefit for masking] → the benefit is the removal of the overlap, which the comparison shows
  leaves the results unchanged; the bound is carried by the uncapped paths.

## Migration Plan

No data, schema or configuration change. Merge normally; rollback is a revert of the pull request.

## Open Questions

None.
