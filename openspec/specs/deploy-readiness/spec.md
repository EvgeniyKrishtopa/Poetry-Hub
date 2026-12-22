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

### Requirement: Only main deploys, in Frankfurt (deploy-preparation FR-2)
The repository's hosting configuration SHALL let only a push to `main` create a Vercel deployment: a push to any
other branch, whatever its name (slashes included), and a pull request from such a branch, SHALL create none. Vercel
Functions SHALL run in the `fra1` region (Frankfurt), the region of the Supabase project, and in no other. The
hosted behaviour is checked by the owner, by steps in `docs/pre-deploy-checklist.md`.

#### Scenario: Configuration as committed
- **GIVEN** the repository's `vercel.json`
- **WHEN** it is read
- **THEN** its function regions are exactly `fra1`, deployments are on for `main`, and every other branch name,
  `feature/x` and `chore/y` included, matches a rule that turns them off

#### Scenario: Push to main
- **GIVEN** the Vercel project connected to the repository
- **WHEN** a commit lands on `main`
- **THEN** a production deployment is built, and its functions run in `fra1`

#### Scenario: Push to another branch
- **GIVEN** the Vercel project connected to the repository
- **WHEN** a commit is pushed to `feature/x`, or a pull request is opened from it
- **THEN** no deployment is created for it

### Requirement: Node 24 on the host (deploy-preparation FR-3)
`package.json` SHALL declare `engines.node` as `24.x`, the major version `.nvmrc` names, so the host builds and runs
the app on the latest Node 24 whatever its own project setting says.

#### Scenario: Same major as .nvmrc
- **GIVEN** `.nvmrc` names 24
- **WHEN** `package.json` is read
- **THEN** `engines.node` is `24.x`

#### Scenario: The two drift apart
- **GIVEN** `.nvmrc` is changed to another major and `engines.node` is not
- **WHEN** the unit tests run
- **THEN** a test fails naming both versions

### Requirement: The free database is kept awake (deploy-preparation FR-4)
A GitHub Actions workflow SHALL run four times a day and on manual dispatch and read at most one public poem id
(`/rest/v1/poems`) of the hosted project, sending only the publishable key, in `apikey`. Address and key SHALL come
from two repository variables; blank counts as not set. A run SHALL succeed only on a 2xx answer whose content type
is JSON, or with neither variable set. A key that is not a publishable key (`sb_publishable_` followed by printable
ASCII) SHALL fail the run before any request. The script SHALL print the status or error kind, never the body or the
key (GitHub's own listing of a step's variables is accepted, design D6).

#### Scenario: Awake project
- **GIVEN** both variables name a hosted project whose poems table is empty
- **WHEN** the workflow runs
- **THEN** it reads once, the answer is 200 with an empty JSON list, and the run succeeds

#### Scenario: Refused read
- **GIVEN** both variables are set and the project answers 401, or any status from 300 up, a redirect included
- **WHEN** the workflow runs
- **THEN** the redirect is not followed, the run fails, and what the script prints names the status and holds
  neither the answer's body nor the key

#### Scenario: No answer
- **GIVEN** the project does not answer within 30 seconds, or the address cannot be reached
- **WHEN** the workflow runs
- **THEN** the run fails and its log names a timeout or a network error, with the cause's code (`ENOTFOUND`, say)
  when Node gives one

#### Scenario: Malformed address
- **GIVEN** the address variable holds a value that is not an address, such as `xyz.supabase.co` with no scheme
- **WHEN** the workflow runs
- **THEN** no request is made, the run fails, and its log says the address variable is not a valid address

#### Scenario: Key that is not a publishable key
- **GIVEN** the key variable holds a value that does not start with `sb_publishable_` (a `sb_secret_…` key or a
  legacy JWT, say), or holds a character that cannot be sent in a header
- **WHEN** the workflow runs
- **THEN** no request is made, the run fails, and its log says the key variable is not a publishable key and prints
  no part of the value

#### Scenario: An answer that is not JSON
- **GIVEN** both variables are set and the address answers 200 with something that is not JSON (a site that is not a
  Supabase project)
- **WHEN** the workflow runs
- **THEN** the run fails, and its log names the status and says the answer is not JSON, printing no part of it

#### Scenario: Not configured yet
- **GIVEN** neither repository variable exists, so GitHub passes both as empty strings, or both hold only spaces
- **WHEN** the workflow runs
- **THEN** no request is made, the log shows a notice that the keep-alive is not configured, and the run succeeds

#### Scenario: Half configured
- **GIVEN** the address variable is set and the key variable is not
- **WHEN** the workflow runs
- **THEN** no request is made, the run fails, and its log names the key variable

#### Scenario: Schedule
- **GIVEN** the workflow file on `main`
- **WHEN** it is read
- **THEN** it runs on manual dispatch and on a schedule of four times a day at 17 minutes past the hour, its only
  `run:` step is `npm run keep-alive`, a script `package.json` defines, and its job stops after 10 minutes
  (`ci-pipeline` NFR-3, NFR-5)

### Requirement: Uploads fit the host's request limit (deploy-preparation NFR-1)
The Server Action request body limit SHALL be `4.5mb`, the figure of the host's own request limit: large enough for
a request carrying the largest allowed photo or illustration (author-profiles FR-8, poem-management FR-4) with the
form's other fields, and lowered from `6mb`, which let a local production build accept requests the host refuses.

#### Scenario: Configured limit
- **GIVEN** the app's Next.js configuration
- **WHEN** it is read
- **THEN** the Server Action body limit is `4.5mb`

#### Scenario: The file limit outgrows the request limit
- **GIVEN** the upload limit is raised so that the largest allowed file plus 64 KiB for the form's other fields is
  more than 4 500 000 bytes, or more than the body limit
- **WHEN** the unit tests run
- **THEN** a test fails

#### Scenario: The largest allowed illustration reaches the app
- **GIVEN** a production build running locally and a valid JPEG illustration within 64 KiB below 4 × 1024 × 1024
  bytes, most of whose size is a metadata block that re-encoding drops, so its re-encoded copy is far under the limit
- **WHEN** an author creates a poem with it
- **THEN** the request is not refused for its size, and the poem is stored with the illustration

### Requirement: No secret in the keep-alive (deploy-preparation NFR-2)
The keep-alive workflow SHALL reference no repository secret and SHALL run with a read-only repository token
(`contents: read`). The only credential it sends SHALL be the publishable key, which is public by design and is kept
in a repository variable, not a secret.

#### Scenario: Workflow as committed
- **GIVEN** the keep-alive workflow file
- **WHEN** it is read
- **THEN** it references no `secrets.` value, its permissions are `contents: read` only, and its two inputs come
  from `vars.`, set as environment variables of the step that runs `npm run keep-alive`

