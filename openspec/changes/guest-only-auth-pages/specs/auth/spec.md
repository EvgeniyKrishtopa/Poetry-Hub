## ADDED Requirements

### Requirement: Sign-in and sign-up pages are for guests (guest-only-auth-pages FR-1, NFR-1)
The proxy SHALL redirect a signed-in page request for `/login` or `/signup` to `/` with HTTP 307, before any page renders. A page request is a GET or HEAD without a `Next-Action` header. Signed-out requests, requests whose session state is unknown, and other methods (Server Action calls included, so a sign-in or sign-up submit is never interrupted) SHALL pass through. The redirect SHALL carry the session refresh's cookies, the four security headers, and `Cache-Control: private, no-store`, and SHALL NOT carry the request's query string or any return-to parameter. `/reset-password`, `/auth/confirm` and `/auth/callback` SHALL NOT be redirected. A request for `/login` whose first `error` query parameter equals `recovery-failed` (other parameters do not matter, a trailing slash is allowed) SHALL NOT be redirected either, because a signed-in reader whose recovery session is no longer fresh, or who opens a dead recovery link, is sent there to be offered a new recovery letter (password-recovery FR-3, FR-4); any other `error` value, or none, is redirected. The decision SHALL use the session state the refresh already reports (auth FR-6), with no extra Supabase call (guest-only-auth-pages NFR-1).

#### Scenario: Signed-in reader opens the sign-in page
- **GIVEN** a GET request for `/login` whose session state is signed-in
- **WHEN** the proxy handles it
- **THEN** the response is a 307 whose `Location`, resolved against the request URL, has the request's origin, the path `/`, and no query string
- **AND** it carries all four security headers and `Cache-Control: private, no-store`

#### Scenario: Signed-in reader opens the sign-up page
- **GIVEN** a GET request for `/signup` whose session state is signed-in
- **WHEN** the proxy handles it
- **THEN** the response is a 307 to `/`

#### Scenario: Query string and trailing slash
- **GIVEN** signed-in GET requests for `/login?error=confirm-failed`, and another for `/signup/`
- **WHEN** the proxy handles them
- **THEN** both are redirected to `/` with no query string
- **AND** a signed-in GET for `/login-help` or `/signups` is not redirected

#### Scenario: HEAD request
- **GIVEN** a HEAD request for `/login` whose session state is signed-in
- **WHEN** the proxy handles it
- **THEN** it is redirected to `/` like a GET

#### Scenario: Guest opens the pages
- **GIVEN** a GET request for `/login` or `/signup` whose session state is signed-out
- **WHEN** the proxy handles it
- **THEN** it passes through and the page renders

#### Scenario: Session state unknown
- **GIVEN** a GET request for `/login` whose session state is unknown (Supabase unreachable or not configured)
- **WHEN** the proxy handles it
- **THEN** it passes through and the page renders

#### Scenario: Form submit is never redirected
- **GIVEN** a POST request for `/login` with a `Next-Action` header, whose session state is signed-in
- **WHEN** the proxy handles it
- **THEN** it passes through

#### Scenario: Signed-in reader with an expired recovery session
- **GIVEN** a signed-in GET request for `/login?error=recovery-failed`
- **WHEN** the proxy handles it
- **THEN** it passes through (the page's own message and offer are covered by the password-recovery tests)
- **AND** a signed-in GET for `/login/?error=recovery-failed` or `/login?error=recovery-failed&x=1` passes through too
- **AND** a signed-in GET for `/login?error=confirm-failed` or `/login?error=recovery-failed-x` is redirected to `/`

#### Scenario: Recovery and link routes stay reachable
- **GIVEN** a signed-in GET request for `/reset-password`, `/auth/confirm` or `/auth/callback`
- **WHEN** the proxy handles it
- **THEN** it passes through

#### Scenario: Refreshed session cookies ride on the redirect
- **GIVEN** a signed-in refresh that also sets session cookies
- **WHEN** the proxy redirects `/login` to `/`
- **THEN** the redirect response carries those `Set-Cookie` headers

#### Scenario: One session read
- **GIVEN** a signed-in GET request for `/login`
- **WHEN** the proxy redirects it
- **THEN** `getClaims` was called once for that request (guest-only-auth-pages NFR-1)
