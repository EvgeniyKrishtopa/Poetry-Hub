## Purpose

Text that a stranger or a long edit can make large is handled by a few small patterns. This capability fixes that each of them gives the same result as before and does work in step with the input, so a long, crafted input cannot stall the page or the server. Masking stays the barrier in front of the error tracker (ADR 0029).

## ADDED Requirements

### Requirement: A cut input drops its last word (FR-1)
When a message is longer than the input limit of `maskErrorMessage`, the system SHALL cut it at that limit and drop the last word of the cut, meaning the run of non-whitespace characters at its end, so that half of a value never reaches the later masks. The work SHALL grow in step with the cut's length.

#### Scenario: The cut falls inside a word
- **GIVEN** a message longer than the input limit whose limit falls inside a word
- **WHEN** it is masked
- **THEN** the half word is not in the output, as before

#### Scenario: The cut ends on whitespace
- **GIVEN** a message longer than the input limit whose cut ends on a space
- **WHEN** it is masked
- **THEN** nothing but the cut is removed

#### Scenario: A cut after any character
- **GIVEN** messages built so that the cut lands at each position of a short string of letters, digits, spaces, tabs, line breaks, `@` and `.`, and inside an email address, an id or token, an IPv4 and an IPv6 address, a query parameter and a quotation, each preceded by a filler that the masks collapse to a short text so that the compared first 500 characters are the string's own masked text
- **WHEN** they are masked
- **THEN** each output equals the output of the previous `maskErrorMessage`

### Requirement: Parameter and quotation masks keep their spans (FR-2)
The system SHALL mask `?` or `#` followed by a token that contains `=` as `[params]`, and SHALL mask a `«` quotation, closed or running to the end of the input, as `«[text]»`, replacing exactly the spans the previous patterns replaced.

#### Scenario: A query with several equals signs
- **GIVEN** a message holding `?a=b=c&d=e`
- **WHEN** it is masked
- **THEN** the whole token is replaced by `[params]`, as before

#### Scenario: A mark without a value
- **GIVEN** a message holding `?` or `#` with no `=` in its token
- **WHEN** it is masked
- **THEN** that token is left to the later masks, as before

#### Scenario: A quotation that never closes
- **GIVEN** a message with `«` and no `»`
- **WHEN** it is masked
- **THEN** the text from `«` to the end is replaced by `«[text]»`, as before

#### Scenario: Many opening marks
- **GIVEN** a message made of many `«` with no `»`
- **WHEN** it is masked
- **THEN** the output equals the previous output for the same message

### Requirement: An event's addresses lose query and fragment (FR-3)
The system SHALL remove from every address in an error event (frame file names, absolute paths and the request address) everything from the first `?` or `#` to the end, and SHALL leave an address with neither unchanged.

#### Scenario: A query and a fragment
- **GIVEN** an address `https://example.test/a?x=1#top`
- **WHEN** the event is scrubbed
- **THEN** the address is `https://example.test/a`

#### Scenario: A fragment before a query
- **GIVEN** an address `https://example.test/a#top?x=1`
- **WHEN** the event is scrubbed
- **THEN** the address is `https://example.test/a`

#### Scenario: Neither
- **GIVEN** an address with no `?` and no `#`
- **WHEN** the event is scrubbed
- **THEN** the address is unchanged

### Requirement: The sender check (FR-4)
`EMAIL_FROM_PATTERN` SHALL stay an exported regular expression that accepts `name@host.tld` and `Display Name <name@host.tld>` and rejects a line break, a second `@` and a missing host. It SHALL accept and reject every sender exactly as the previous pattern did, including a host with an empty label (`a@b..c`, `a@.b.c`, `a@b.c.`), which both accept.

#### Scenario: The two accepted forms
- **GIVEN** `noreply@mail.example.test` and `Poetry Hub <noreply@mail.example.test>`
- **WHEN** `readEmailConfig` reads each as `EMAIL_FROM`
- **THEN** each is accepted

#### Scenario: Rejected as before
- **GIVEN** a sender with a line break, with two `@`, with no dot in the host, or with no host
- **WHEN** `readEmailConfig` reads it
- **THEN** it answers that `EMAIL_FROM` is malformed

#### Scenario: An empty host label
- **GIVEN** `a@b..c`, `a@.b.c` or `a@b.c.`
- **WHEN** `readEmailConfig` reads it
- **THEN** it is accepted, as before

#### Scenario: Every sender up to a small length
- **GIVEN** all strings up to a small length over `a`, `.`, `@`, `<`, `>`, a space and a line break, and the previous pattern kept in a test as a reference
- **WHEN** both patterns test each string
- **THEN** their answers are equal for every string

### Requirement: The stanza separator keeps its result (FR-5)
When the separator is applied, the system SHALL remove the whole blank lines (a line break followed by spaces or tabs, repeated) that end the text before the selection, SHALL keep trailing spaces that have no line break before them, and SHALL give the same text and cursor as before.

#### Scenario: Blank lines before the cursor
- **GIVEN** a stanza followed by two blank lines, one of them with spaces and a tab
- **WHEN** the separator is applied at the end
- **THEN** one empty line is left on each side of the separator and the cursor is after it

#### Scenario: Trailing spaces without a line break
- **GIVEN** text ending in `word  ` with no line break before the spaces
- **WHEN** the separator is applied at the end
- **THEN** the spaces stay

#### Scenario: A long run of line breaks before one letter
- **GIVEN** a text before the cursor made of 100 000 line breaks followed by one letter
- **WHEN** the separator is applied
- **THEN** it returns within the bound of FR-6

### Requirement: Bounded time on adversarial input (FR-6)
The sender check and the stanza separator, whose previous patterns took seconds on a crafted input, SHALL return within 250 ms on that input at 100 000 characters. For the sender check the input is `a@b` followed by `.b` repeated and a trailing space; for the separator it is 100 000 line breaks followed by one letter before the cursor (line breaks alternating with letters are fast on the previous pattern and are not the input). The other paths have no such bound: the masks only ever see 5000 characters, because the input is cut first, and the address cleaning's previous pattern was already linear. Their tests are regression guards that call the public function on a long input and expect an answer in 2 seconds.

#### Scenario: The sender check on a crafted host
- **GIVEN** a sender `a@b` followed by `.b` repeated to 100 000 characters and ending in a space
- **WHEN** `readEmailConfig` reads it as `EMAIL_FROM`
- **THEN** it answers within 250 ms

#### Scenario: The separator on a crafted text
- **GIVEN** a text made of 100 000 line breaks followed by one letter, with the cursor at the end
- **WHEN** the separator is applied
- **THEN** it answers within 250 ms

#### Scenario: Regression guard on the other paths
- **GIVEN** a message of 100 000 characters of `«`, of `?`, and of a word ending in a space, and an address of 100 000 `?` and `#`
- **WHEN** `maskErrorMessage` and `scrubErrorEvent` run on them
- **THEN** each answers within 2 seconds

### Requirement: Masking and the other tests stay as they are (NFR-1)
Every test of `maskErrorMessage`, `scrubErrorEvent`, `readEmailConfig` and `applyFormat` that exists before this change SHALL pass after it without being edited. New tests, in new files, SHALL compare each rewritten path with the previous code, kept in the test file as a reference: for masking the whole previous `maskErrorMessage` (the cut, all masks and the final slice), for the others the previous pattern or function.

#### Scenario: Existing tests
- **GIVEN** the tests of the four modules as they are on `main`
- **WHEN** `npm run test:coverage` runs after the change
- **THEN** they all pass and none was edited

#### Scenario: Comparison with the previous code
- **GIVEN** the previous code kept in a test as a reference and generated and crafted inputs
- **WHEN** both the reference and the new code run on each input
- **THEN** their outputs are equal

### Requirement: Public interfaces unchanged (NFR-2)
No exported name, type or signature of the four modules SHALL change, and `EMAIL_FROM_PATTERN` SHALL stay a `RegExp`.

#### Scenario: Types and unused exports
- **GIVEN** the changed files
- **WHEN** `npm run typecheck` and `npm run knip` run
- **THEN** both pass and no export is added or removed

### Requirement: Findings are read, not set (NFR-3)
No step of the change SHALL set, accept or mute a SonarQube finding or make a SonarQube result a required check. The effect SHALL be read from the SonarQube analysis of the pull request into `main` (ADR 0027).

#### Scenario: The analysis no longer lists the findings
- **GIVEN** the pull request into `main` with this change
- **WHEN** its SonarQube analysis is read through the MCP connection
- **THEN** none of the six S8786 findings is listed for the four source files, any S8786 finding listed in a `tests/` file is reported to the owner, and a finding anywhere else is a follow-up
