## ADDED Requirements

### Requirement: Owner's title read needs a session (pre-deploy-bug-fixes FR-1, FR-2)

On the owner's poem and collection pages with an id, the trail SHALL read the profile and the title only after
the session check. A signed-out request SHALL read neither and log no failure. A signed-in owner's visit on a
production build SHALL log no error and report nothing. An undecided session check reads as before.

#### Scenario: Signed-in owner on a production build
- **GIVEN** a signed-in author with a public profile, on a production build
- **WHEN** they open each of their poem and collection pages that has an id in its address
- **THEN** each trail holds the title, and the server log has no prerender error and no failed profile read

#### Scenario: Signed-out render
- **GIVEN** a request with no session
- **WHEN** the trail of an owner's poem or collection page is rendered
- **THEN** no profile or title is read and nothing is logged as a failure

#### Scenario: Sign-out from an owner's page
- **GIVEN** a signed-in author on `/account/poems/<id>`
- **WHEN** they sign out
- **THEN** the server log has no `42501` line, whichever read it would come from

## MODIFIED Requirements

### Requirement: Same trail for every visitor (FR-5)
The trail SHALL be identical for every visitor, signed in or not, and SHALL NOT depend on the session, with one exception: on the owner's pages with a poem or collection id, the title item is read from the signed-in owner's work, which only that owner can open (add-poem-creation FR-8, pre-deploy-bug-fixes FR-2).

#### Scenario: Signed-in and signed-out visitors see the same trail
- **GIVEN** a signed-out visitor and a signed-in reader
- **WHEN** each opens `/authors`
- **THEN** both see the same trail items, links, and highlight
