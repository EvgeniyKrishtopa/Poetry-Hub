# security-observability Specification

## Purpose
TBD - created by archiving change pre-deploy-security-hardening. Update Purpose after archive.
## Requirements
### Requirement: Errors reach the error tracker (pre-deploy-security-hardening FR-12)
An unexpected server error and an unexpected browser error SHALL reach the configured error tracker. An event SHALL carry no cookie, request header, request body, user identity, email address, token or URL query string. It SHALL carry the exception message with these masked: email addresses, query and fragment parameters, long identifiers and tokens, IP addresses, text in double quotes or «», and Cyrillic text; and cut to 500 characters. Unexpected throws inside Server Actions, which never reach Next's error hook, SHALL be reported too. Only errors SHALL be sent: no performance traces and no session replay. Without a configured tracker the app SHALL run unchanged. Failures the app catches and answers itself are governed by FR-19.

#### Scenario: Server error
- **GIVEN** a configured tracker
- **WHEN** a request throws on the server
- **THEN** an event arrives with no cookie, header or address

#### Scenario: Server Action throw
- **GIVEN** a configured tracker
- **WHEN** an action throws unexpectedly and answers its generic message
- **THEN** one event arrives, with the masked exception message and without the input

#### Scenario: Message holding reader data
- **GIVEN** an error message quoting an email address, a token and Russian text
- **WHEN** the event is sent
- **THEN** the message arrives with each of them replaced by a placeholder

#### Scenario: Browser error with a token in the URL
- **GIVEN** a page URL with a query string
- **WHEN** a script error occurs
- **THEN** the event's URLs carry no query string

#### Scenario: Not configured
- **GIVEN** no DSN
- **WHEN** the app builds and runs
- **THEN** it behaves as before and sends nothing

### Requirement: Handled failures reach the error tracker (pre-deploy-security-hardening FR-19)
A failure that the server catches and answers with a failure value instead of a throw SHALL reach the configured error tracker as one event when it is unexpected. Unexpected means:

- a Supabase answer that `classifySupabaseError` classifies `unknown` or `unavailable`, or a row that fails its schema;
- a Supabase answer classified `unauthenticated` on the cookie-less public client, which carries no reader session, so the answer means the app's own key was refused;
- a Contentful failure (unreachable, refused token, GraphQL or HTTP error, an entry that fails validation), and a missing entry that has no built-in copy, such as the about and privacy pages; a missing entry that built-in copy replaces (the home banner and greeting) keeps its log line only;
- Cloudflare Turnstile, Telegram or Resend refusing the app's secret, not configured, timing out, unreachable, or answering an HTTP error;
- a missing revalidation secret, or a site address setting that is not an absolute URL;
- input that the app's own form or board could not have produced, where the server already logs its rejection: saving a collection's poems and moving a work on the board, and only when the caller is signed in, since anyone can post such input (a refusal by an action's input schema stays silent, as today);
- a throw caught by a best-effort step (a cache tag expiry, an admin notice, a file cleanup), an image the server could not re-encode (it cannot tell a broken file from its own failure), and page metadata that could not be built;
- an HTTP 429 from Supabase itself, the auth forms' `rate-limited` answer included (its security line is written too), and the email send limit on a recovery request, which the form answers as sent: every call reaches Supabase from the app server, so it limits the whole site, not one reader, and the email send limit may be the project's hourly limit, under which every reader is told the letter was sent and none is.

Expected outcomes SHALL NOT be sent: a signed-out session or an invalid or expired token (`unauthenticated` on a client that carries the reader's session), a restricted account, an admin call refused because the caller is not an admin or lacks the second factor, a reached limit of the app's own (`consume_write_allowance` scopes, such as content writes, the password reset limit and the admin code limit), a rejected captcha token, a visitor cancelling Google sign-in, a confirmation or recovery link that Supabase refuses with a 4xx answer other than 429 (a returned network failure, 5xx or 429 is an outage and is sent), an id in the address that names nothing, and invalid values a reader typed. What a visitor can put in the Google callback address is expected too, since anyone can open it: an `error` parameter, a missing code, and a code that Supabase refuses with a 4xx other than 429 keep their log line only; the Google sign-in failures that are sent are those the server's own call establishes, an outage of the code exchange, a failed start and a missing Supabase configuration. An outage met by an auth form (sign-in, sign-up, sign-out, recovery request, password change: no answer or a 5xx) is a handled failure like any other and is logged and sent (added by defect fix). Security events (FR-13) stay log lines only, except the Supabase 429 behind an auth form's `rate-limited` line, which is also sent, as above.

One failure SHALL be sent once: a line that follows a failure a lower layer has already decided on is not sent again, and a line that fits none of the unexpected categories above stays a log line.

The proxy SHALL send nothing: its session check runs on every request and repeats what a page's own session check sends. A missing Supabase configuration is therefore sent only from the Google sign-in start and callback, which log it as one of their failures; the proxy and the DAL, which skip it, send nothing for it.

The event's message SHALL be the line the server logs for the failure, which names the area, the operation and the failure kind, and the reason and HTTP status where the failure has them, in the line itself and with no double quotes or JSON, so that FR-12's masking keeps them; the line holds no reader data. Lines that already carry their reason that way keep their format; a line that gains its reason (one that logged it as a separate argument, or a new line) writes it as `key=value` text. The event SHALL pass the scrubbing and masking of FR-12. A failure inside a cached read SHALL be sent when the read runs, not again for each request that the fresh cached failure answers; once the entry goes stale, the background refresh is a new run and sends again if it fails. The session check SHALL run once per request, so one page render sends at most one event for it.

In the browser, a Server Action call that rejects and that the calling code catches SHALL be sent as one event carrying the error's name and masked message and none of the form's values, when the browser reports itself online, and SHALL NOT be sent when it reports itself offline.

Without a configured tracker the app SHALL log the same lines as with one and send nothing.

#### Scenario: Database failure classified unknown
- **GIVEN** a configured tracker
- **WHEN** a poem write answers a code that classifies as `unknown`
- **THEN** one event arrives whose message is the logged line after FR-12's masking, and the author sees the existing failure message

#### Scenario: Supabase unreachable for a cached read
- **GIVEN** a configured tracker and a public author page whose poems read cannot reach Supabase
- **WHEN** the page is requested twice before the cached failure goes stale
- **THEN** one event arrives for the poems read, and both responses show the unavailable state

#### Scenario: Public read with a refused key
- **GIVEN** a configured tracker and a publishable key that Supabase refuses
- **WHEN** a public page reads through the cookie-less client and its reads get `unauthenticated`
- **THEN** one event arrives for each failing read, with no merging within the request, and the page shows its unavailable state

#### Scenario: External service refuses the secret
- **GIVEN** a configured tracker
- **WHEN** Telegram refuses the bot token on a contact send
- **THEN** one event's masked message still names the failure reason and the HTTP status, and holds none of the submitted values

#### Scenario: Recovery request over Supabase's email send limit
- **GIVEN** a configured tracker
- **WHEN** Supabase answers a recovery request with `over_email_send_rate_limit`
- **THEN** the form shows its sent answer, the `rate-limited` security line is written, and one event arrives

#### Scenario: Expected refusal
- **GIVEN** a configured tracker
- **WHEN** a write is refused for a restricted account, a write limit is reached, or a captcha token is rejected
- **THEN** no event is sent, and the existing log or security line is written

#### Scenario: Admin call by a non-admin
- **GIVEN** a configured tracker
- **WHEN** an `admin_*` function answers `42501` for a caller who is not an admin
- **THEN** the plain `[admin]` failure line and the `admin-refused` security line are written as before, and no event is sent

#### Scenario: Proxy cannot check the session
- **GIVEN** a configured tracker and Supabase Auth unreachable
- **WHEN** the proxy refreshes the session
- **THEN** it logs its line as before and sends no event

#### Scenario: Rejected action call while online
- **GIVEN** a configured tracker and a browser that reports itself online
- **WHEN** a form's Server Action call rejects
- **THEN** one event arrives with the error's name and masked message and no form value, and the form shows its existing failure

#### Scenario: Rejected action call while offline
- **GIVEN** a configured tracker and a browser that reports itself offline
- **WHEN** a form's Server Action call rejects
- **THEN** no event is sent

#### Scenario: Not configured, handled failure
- **GIVEN** no DSN
- **WHEN** a handled failure occurs on the server or in the browser
- **THEN** the same line is logged as with a tracker, and nothing is sent

### Requirement: Security events as structured lines (pre-deploy-security-hardening FR-13)
The server SHALL write one structured log line for each failed sign-in, each captcha or rate-limit refusal, each `42501` refusal from an `admin_*` function, and each password change refused because the session is not a recovery session (`password-change-refused`; an unavailable check writes none). `sign-in-failed` means wrong credentials, a restricted account, an unconfirmed address or a wrong admin code; a captcha or rate-limit refusal writes only its own line, and an outage writes none. Rate-limit refusals are those of the auth forms, the contact form and the admin code limit, not of content writes. A line SHALL hold only the kind, the event name and the source: no address, form input, user id, token or client IP.

#### Scenario: Wrong password
- **GIVEN** a sign-in with a wrong password
- **WHEN** the action answers
- **THEN** one `sign-in-failed` line is written, holding no address

#### Scenario: Captcha refusal
- **GIVEN** a rejected captcha token on an auth form or the contact form
- **WHEN** the action answers
- **THEN** one `captcha-refused` line names the source

#### Scenario: Password change without a recovery session
- **GIVEN** a session that is not a recovery session
- **WHEN** `updatePasswordAction` refuses it
- **THEN** one `password-change-refused` line names the source `auth`

#### Scenario: Admin refusal
- **GIVEN** an `admin_*` call answers `42501`
- **WHEN** the app handles it
- **THEN** one `admin-refused` line is written

