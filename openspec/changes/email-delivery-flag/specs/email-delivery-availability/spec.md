# Spec Delta

## Purpose

Says whether the site can send email and what readers and the admin get when it cannot. Where it is off, these
requirements take precedence over `auth`, `password-recovery`, `moderation-notifications` and `violation-review`.

## ADDED Requirements

### Requirement: Off unless switched on (FR-1)
Email delivery SHALL be on only when the server variable `EMAIL_DELIVERY_ENABLED` is exactly `true`. Any other
value, an empty one, or none SHALL mean off.

#### Scenario: No variable
- **GIVEN** `EMAIL_DELIVERY_ENABLED` is unset
- **WHEN** the app decides whether email delivery is on
- **THEN** it is off

#### Scenario: Another value
- **GIVEN** `EMAIL_DELIVERY_ENABLED` is `1`, `TRUE` or an empty string
- **WHEN** the app decides
- **THEN** it is off

### Requirement: Sign-in page offers Google only (FR-2)
When off, `/login` SHALL show its heading, the Google button and the Google notices, and no email or password
field, captcha block, «Войти» button, recovery offer, the form's link to `/signup`, separator «или», Google hint line or email-link alert. The
session-expired notice SHALL still show.

#### Scenario: Guest opens the page
- **GIVEN** email delivery is off
- **WHEN** a guest requests `/login`
- **THEN** «Войти через Google» is shown and there is no textbox, password input, captcha block or «Войти» button

#### Scenario: Old email-link address
- **GIVEN** email delivery is off
- **WHEN** a guest requests `/login?error=recovery-failed` or `?error=confirm-failed`
- **THEN** no alert and no recovery offer is shown

#### Scenario: Google notice still shows
- **GIVEN** email delivery is off
- **WHEN** a guest requests `/login?error=google-cancelled`
- **THEN** the cancelled notice is shown above the button

#### Scenario: Session expired
- **GIVEN** email delivery is off and a write found the session expired
- **WHEN** the reader arrives at `/login`
- **THEN** «Сессия истекла. Войдите снова.» is shown

### Requirement: Sign-up page offers Google only (FR-3)
When off, `/signup` SHALL show its heading, the Google button and the Google notices, and no email or password
field, captcha block, «Зарегистрироваться» button, the form's link to `/login`, separator «или» or Google hint
line. The site header, its «Войти» link included, is unchanged.

#### Scenario: Guest opens the page
- **GIVEN** email delivery is off
- **WHEN** a guest requests `/signup`
- **THEN** «Зарегистрироваться через Google» is shown and there is no textbox, password input or captcha block

### Requirement: Password actions refuse (FR-4)
When off, the sign-in, sign-up, recovery-request and new-password actions SHALL answer their `unavailable` failure
and make no Supabase call of their own, even when called directly. The proxy's session refresh, which runs on
every request, is not part of the action. Input validation still runs first: input that fails its schema gets its
validation errors.

#### Scenario: Direct call with valid input
- **GIVEN** email delivery is off
- **WHEN** any of the four actions is called with input that passes its schema
- **THEN** it answers `unavailable`
- **AND** no Supabase client is created, so no account, session, letter or password changes

#### Scenario: Direct call with invalid input
- **GIVEN** email delivery is off
- **WHEN** one of the four actions is called with input that fails its schema
- **THEN** it answers the validation errors, and no Supabase call is made

#### Scenario: Direct call with a recovery session
- **GIVEN** email delivery is off and the caller holds a recovery session
- **WHEN** the new-password action is called
- **THEN** it answers `unavailable` without reading the session or spending the allowance

### Requirement: No new-password page (FR-5)
When off, a request for `/reset-password`, with any query, SHALL be redirected to `/login`, with no query, and show no
form and no done notice, without reading the session.

#### Scenario: Direct visit
- **GIVEN** email delivery is off
- **WHEN** `/reset-password` or `/reset-password?status=updated` is requested
- **THEN** the visitor ends on `/login`

### Requirement: Email links open no session (FR-6)
When off, `GET /auth/confirm` SHALL make no Supabase call of its own, verify no token and open no session. It SHALL
answer the same redirect as for a failed link of that type. The proxy's session refresh is not part of the route.

#### Scenario: A confirmation or recovery link
- **GIVEN** email delivery is off
- **WHEN** `/auth/confirm?token_hash=…&type=email` or `type=recovery` is requested
- **THEN** the answer is a 303 to `/login` with the type's error value, and no token is verified

### Requirement: Precedence over the older specs (FR-7)
When on, every requirement of `auth`, `password-recovery`,
`moderation-notifications` and `violation-review` SHALL hold as before this change. When off, the requirements of
this capability SHALL take precedence over those specs and `google-sign-in` wherever they conflict.

#### Scenario: A conflicting older requirement
- **GIVEN** email delivery is off
- **WHEN** `auth` asks `/login` for a password form and this capability forbids it
- **THEN** `/login` shows no password form

#### Scenario: Existing checks
- **GIVEN** email delivery is on
- **WHEN** the unit tests and the recorded browser scenarios run
- **THEN** they pass, including sign-in with the seeded password accounts

### Requirement: Server-only flag and prerendered pages (NFR-1)
The flag SHALL be read only on the server and never carry the `NEXT_PUBLIC_` prefix. Reading it SHALL NOT make
`/login` or `/signup` fully dynamic, and a build without the variable SHALL succeed.

#### Scenario: Build without the variable
- **GIVEN** `EMAIL_DELIVERY_ENABLED` is unset or `false` in the build environment
- **WHEN** `npm run build` runs
- **THEN** it succeeds, `/login` and `/signup` keep their rendering mode, and they show Google only

### Requirement: Deploy documents match the launch (NFR-2)
The environment and pre-deploy documents SHALL describe the flag, a launch with Google sign-in only and no email,
and the built-in sender's real limit, and SHALL NOT require SMTP, a sender domain, Resend, the two email templates
or the recovery wording for launch. Feature descriptions SHALL keep email sign-in and letters, marked as off in
production by the flag. Ready Russian text for the privacy policy and the About rules SHALL be in `docs/`, linked
from the pre-deploy checklist.

#### Scenario: Direct calls after the deploy
- **GIVEN** the deployed site and hosted project
- **WHEN** the owner calls Supabase Auth directly for password sign-up, password sign-in and recovery without a
  captcha token, as the checklist says
- **THEN** each is refused; the checklist states that an accepted call stops the launch, that this proves the
  captcha, and that only `npm run check:hosted` proves the Email provider is off

#### Scenario: Owner follows the checklist
- **GIVEN** an empty hosted project
- **WHEN** the owner follows `docs/pre-deploy-checklist.md`
- **THEN** the owner signs up with Google, sets no SMTP or letter template, and `npm run check:hosted` passes

### Requirement: No warning when off (FR-9)
When off, a violation case SHALL offer no «send warning» action, and the warning action SHALL answer the existing
missing-config failure without sending a letter or marking the case. The ground choice SHALL NOT describe a warning
step.

#### Scenario: Open harmful-content case
- **GIVEN** email delivery is off and an open `harmful-content` case with no warning
- **WHEN** the admin opens the review list
- **THEN** the row offers ground switch, block, ban and remove, and no warning

#### Scenario: Direct call
- **GIVEN** email delivery is off
- **WHEN** the warning action is called for that case
- **THEN** it answers the missing-config failure, no letter is sent and the case stays `waiting`

#### Scenario: Ground choice
- **GIVEN** email delivery is off
- **WHEN** the admin opens the ground choice, on `/admin` or on an author, poem or collection page
- **THEN** «Вредный текст» keeps its description without «Сначала предупреждение, затем сутки на реакцию.»

### Requirement: No standard email when off (FR-10)
When off, a block, ban or admin delete SHALL attempt no letter, record no notice outcome, and tell the admin
nothing about email.

#### Scenario: Block
- **GIVEN** email delivery is off
- **WHEN** the admin blocks a user
- **THEN** the user is blocked and the success line mentions no email

#### Scenario: Delete a poem
- **GIVEN** email delivery is off
- **WHEN** the admin deletes another author's poem
- **THEN** the author page shows no «email not sent» line

#### Scenario: Delete a collection
- **GIVEN** email delivery is off
- **WHEN** the admin deletes another author's collection
- **THEN** no letter is attempted and no line about email shows

### Requirement: No "not warned" confirmation when off (FR-11)
When off, a case with no warning SHALL carry no early-block note: block runs on one click and the ban confirmation
has no early-block line. A case already warned SHALL keep its deadline and note.

#### Scenario: Block an unwarned harmful-content case
- **GIVEN** email delivery is off and an open `harmful-content` case with no warning
- **WHEN** the admin presses block
- **THEN** the user is blocked with no confirmation

#### Scenario: Ban an unwarned case
- **GIVEN** email delivery is off and an open `harmful-content` case with no warning
- **WHEN** the admin presses ban
- **THEN** the ban confirmation shows with no early-block line

#### Scenario: A case warned before the switch
- **GIVEN** email delivery is off and a case warned 2 hours ago
- **WHEN** the admin presses block
- **THEN** the confirmation says the deadline has not passed
