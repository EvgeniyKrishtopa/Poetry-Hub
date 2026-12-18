# security-headers Specification

## Purpose
TBD - created by archiving change add-contentful-home-greeting. Update Purpose after archive.
## Requirements
### Requirement: Security headers on page responses (FR-8)
Every page response SHALL include:
- `X-Content-Type-Options: nosniff`
- `Referrer-Policy: strict-origin-when-cross-origin`
- `X-Frame-Options: DENY`
- `Permissions-Policy: camera=(), microphone=(), geolocation=()`

#### Scenario: Home page response carries the headers
- **GIVEN** the application is running
- **WHEN** a browser requests `/`
- **THEN** the response includes all four headers with exactly those values

### Requirement: Static assets are excluded (FR-8)
The header-setting step SHALL NOT run for Next.js static build assets (`/_next/static/…`), optimized images (`/_next/image…`), `favicon.ico`, the hosting platform's own paths (`/_vercel/…`, where analytics reports go), or any request path that contains a dot (`.`) anywhere. Page routes whose path contains a dot (for example `/poems/mr.smith`) are therefore also excluded; this is accepted, and page slugs are expected not to contain dots.

#### Scenario: Static asset request
- **GIVEN** the application is running
- **WHEN** a browser requests a file under `/_next/static/`
- **THEN** the header-setting step does not run for that request

#### Scenario: Dotted path is excluded
- **GIVEN** the application is running
- **WHEN** a browser requests `/poems/mr.smith`
- **THEN** the header-setting step does not run for that request

#### Scenario: Page path is matched
- **GIVEN** the application is running
- **WHEN** a browser requests `/poems/some-poem`
- **THEN** the header-setting step runs for that request

#### Scenario: Analytics report
- **GIVEN** the application is running
- **WHEN** a browser sends a page view to a path under `/_vercel/`
- **THEN** the header-setting step does not run for that request

#### Scenario: Analytics report addresses are fixed
- **GIVEN** a deployment where the platform offers the analytics package other, per-build addresses
- **WHEN** the page-view counter is rendered
- **THEN** its page-view and event addresses are under `/_vercel/insights/`

### Requirement: Baseline Content-Security-Policy (pre-deploy-security-hardening FR-2)
Every response that carries the security headers SHALL also carry `Content-Security-Policy` with `object-src 'none'`, `base-uri 'none'`, `frame-ancestors 'none'` and `form-action 'self' <Supabase origin> https://accounts.google.com`, and no `script-src` or `default-src`. When the Supabase configuration is invalid the policy SHALL omit only the Supabase origin.

#### Scenario: Page response
- **GIVEN** a configured application
- **WHEN** a browser requests `/`
- **THEN** the response carries the four directives with the configured Supabase origin

#### Scenario: Invalid configuration
- **GIVEN** the Supabase URL is missing
- **WHEN** a browser requests `/`
- **THEN** the policy has `form-action 'self' https://accounts.google.com` and the page still answers

#### Scenario: Google sign-in under the policy
- **GIVEN** the policy is sent
- **WHEN** a reader starts a Google sign-in
- **THEN** the browser reaches Google and no CSP violation is reported

### Requirement: Responses do not name the framework (pre-deploy-security-hardening FR-15)
Responses SHALL NOT carry an `X-Powered-By` header.

#### Scenario: Production server
- **GIVEN** a production build is running
- **WHEN** a browser requests `/`
- **THEN** the response has no `X-Powered-By` header

