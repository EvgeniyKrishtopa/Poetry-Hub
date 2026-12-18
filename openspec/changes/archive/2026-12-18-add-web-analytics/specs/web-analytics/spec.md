# Spec Delta

## Purpose

Lets the site owner see basic traffic figures (visits, pages, countries, referrers, devices) without cookies and
without sending the query or fragment of a page's address, and without counting the site admin.

## ADDED Requirements

### Requirement: Page views are counted for guests and readers (FR-1)
The site SHALL report a page view for each page a visitor opens, on first load and on in-site navigation, for guests
and signed-in users who are not the admin, without asking permission. A page is its path: a navigation that changes
only the query need not be reported. It SHALL report no other event.

#### Scenario: First visit
- **GIVEN** a deployed site with Web Analytics enabled and a browser with no cookies
- **WHEN** the visitor opens `/` and then follows a link to `/authors`
- **THEN** a page view is reported for each of the two pages, and no panel asks for consent

### Requirement: The reported address has no query or fragment (FR-2)
The page address in a report SHALL hold the origin and path only (the referrer is left as the browser sends it). A report whose address cannot be read SHALL NOT
be sent.

#### Scenario: Address with a query and a fragment
- **GIVEN** the address is `https://example.test/login?error=x#access_token=y`
- **WHEN** its page view is reported
- **THEN** the reported address is `https://example.test/login`

#### Scenario: Unreadable address
- **GIVEN** an event whose address is not a valid URL
- **WHEN** it is about to be sent
- **THEN** nothing is sent

### Requirement: The admin is not counted (FR-3)
No page view SHALL be reported while the visitor is signed in as the site admin, with or without the second factor,
on any page, nor for any `/admin` page. When the session cannot be read, or it cannot be told whether a signed-in
visitor is the admin, nothing SHALL be reported. A signed-out visitor is a guest. Accepted exception (owner,
2026-12-18): a tab loaded as a guest, while the admin then signs in in another tab, may keep reporting its in-site
navigations until it is reloaded.

#### Scenario: Admin on a public page
- **GIVEN** a signed-in admin
- **WHEN** they open `/authors`
- **THEN** no page view is reported

#### Scenario: Admin before the second factor
- **GIVEN** an admin signed in without the second factor
- **WHEN** they open any page
- **THEN** no page view is reported

#### Scenario: Role cannot be told
- **GIVEN** the session cannot be read, or the admin check is unavailable
- **WHEN** a page is opened
- **THEN** no page view is reported

#### Scenario: Admin section
- **GIVEN** any visitor
- **WHEN** an `/admin` page view is about to be sent
- **THEN** nothing is sent

#### Scenario: Admin signs in after browsing as a guest
- **GIVEN** a guest whose page views were reported
- **WHEN** they sign in as the admin and navigate
- **THEN** no further page view is reported

### Requirement: Analytics stores nothing in the browser (NFR-1)
The site SHALL write no analytics cookie and no analytics entry in browser storage, and SHALL load no analytics tool
that needs either.

#### Scenario: First visit storage
- **GIVEN** a browser with no cookies and empty storage
- **WHEN** it opens `/`
- **THEN** no analytics cookie or storage entry appears

### Requirement: Analytics keeps pages prerendered (NFR-2)
Adding analytics SHALL NOT make any page dynamic, and a build without environment variables SHALL succeed.

#### Scenario: Build
- **GIVEN** no environment variables are set
- **WHEN** `npm run build` runs
- **THEN** it succeeds and `/`, `/privacy`, and `/about` are not marked `ƒ`
