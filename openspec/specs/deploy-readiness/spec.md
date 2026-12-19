# deploy-readiness Specification

## Purpose
TBD - created by archiving change pre-deploy-security-hardening. Update Purpose after archive.
## Requirements
### Requirement: Hosted config check (pre-deploy-security-hardening FR-14)
An npm script SHALL compare the linked hosted project with the expected setup and exit non-zero naming each mismatch: the hosted migration list equal to the repository's (nothing missing, nothing extra); the `reject_banned_signup` Before User Created hook registered; the Site URL equal to the given site address (added 2026-12-01, owner: the letters' links are built on it); Redirect URLs exactly equal to those built from that address (any extra entry fails); captcha on with Turnstile; TOTP enrolment and verification on; the password policy (a minimum length of 12 and required lowercase, uppercase, digits and symbols) and `secure_password_change`; no `example.test` account. It SHALL refuse to run against a CLI link other than the named project. Anything it cannot read SHALL fail the run. It SHALL print no secret or token. It SHALL run only by hand, with the token from the developer's shell.

#### Scenario: Missing migration
- **GIVEN** a repository migration not applied to the hosted project
- **WHEN** the script runs
- **THEN** it exits non-zero naming the migration

#### Scenario: Unregistered hook
- **GIVEN** the hook is off
- **WHEN** the script runs
- **THEN** it exits non-zero naming the hook

#### Scenario: Local Site URL left on the hosted project
- **GIVEN** the hosted Site URL differs from the given site address
- **WHEN** the script runs
- **THEN** it exits non-zero naming the Site URL

#### Scenario: Correct project
- **GIVEN** every expected value matches
- **WHEN** the script runs
- **THEN** it exits zero

#### Scenario: Seeded account on the hosted project
- **GIVEN** the hosted project holds an `example.test` account
- **WHEN** the script runs
- **THEN** it exits non-zero

#### Scenario: Linked to another project
- **GIVEN** the CLI is linked to a project other than the named one
- **WHEN** the script runs
- **THEN** it exits non-zero without comparing anything

#### Scenario: An env file names another project (added by defect fix)
- **GIVEN** an env file in the repository sets `SUPABASE_PROJECT_ID` to a project other than the named one
- **WHEN** the script runs
- **THEN** the migration list is still read from the named project

#### Scenario: No token
- **GIVEN** the token variable is unset, or the API answers an error
- **WHEN** the script runs
- **THEN** it exits non-zero without printing any response body

### Requirement: The seed refuses real accounts (pre-deploy-security-hardening FR-16)
`supabase/seed.sql` SHALL abort before any change when `auth.users` holds an account whose address is not under `example.test`.

#### Scenario: Real account present
- **GIVEN** a database with an account outside `example.test`
- **WHEN** the seed runs
- **THEN** it fails and inserts nothing

#### Scenario: Fresh local database
- **GIVEN** a database just migrated
- **WHEN** `supabase db reset` runs
- **THEN** the seed loads

### Requirement: Hosted providers match a Google-only launch (FR-8)
The hosted check SHALL also fail, naming the setting, unless the Email provider is off, the Google provider is on,
and new users are allowed to sign up.

#### Scenario: Email provider left on
- **GIVEN** the hosted Email provider is enabled
- **WHEN** the script runs
- **THEN** it exits non-zero naming that setting

#### Scenario: Sign-ups closed for everyone
- **GIVEN** new user sign-ups are disabled, or the Google provider is off
- **WHEN** the script runs
- **THEN** it exits non-zero naming that setting

#### Scenario: A field is missing from the answer
- **GIVEN** the API answer lacks one of the three fields
- **WHEN** the script runs
- **THEN** it exits non-zero

