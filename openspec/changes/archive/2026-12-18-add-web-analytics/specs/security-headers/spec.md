# Spec Delta

## MODIFIED Requirements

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
