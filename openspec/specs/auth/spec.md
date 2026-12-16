# auth Specification

## Purpose
TBD - created by archiving change add-supabase-auth. Update Purpose after archive.
## Requirements
### Requirement: Sign-in page (FR-1)
`/login` SHALL render a sign-in form with a labelled email field, a labelled password field, a "Войти" submit button, and a link to `/signup`. Below the form it SHALL render a "Войти через Google" button (google-sign-in FR-G1), shown to every visitor, separated from the form by the word "или".

#### Scenario: Sign-in page renders
- **GIVEN** the app is running
- **WHEN** a browser requests `/login`
- **THEN** the page shows a textbox labelled "Электронная почта", a password input labelled "Пароль", a button "Войти", and a link with `href` `/signup`

#### Scenario: Google button on the sign-in page
- **GIVEN** the app is running and no session exists
- **WHEN** a browser requests `/login`, including after signing out of an account made through Google
- **THEN** the page shows an enabled button "Войти через Google" below the sign-in form's "Войти" button

### Requirement: Sign-in submission (FR-2)
The sign-in form SHALL call `signInAction`. The action SHALL validate input on the server against `signInSchema` (a valid email, a non-empty password and a non-empty captcha token) before any Supabase call. Invalid input SHALL return field errors, which the form shows. Valid input SHALL call Supabase `signInWithPassword` with the token as `captchaToken`; Auth's `captcha_failed` SHALL show the captcha failure message «Не удалось пройти проверку. Попробуйте ещё раз.», in a danger alert directly above the check block. On success the action SHALL set the session cookies and redirect to `/`. On failure the form SHALL show one form-level message chosen by failure kind. The wrong-credentials message SHALL be the same whether or not the email is registered, and after it the form SHALL show the password recovery offer (password-recovery FR-1); no other failure kind shows it.

#### Scenario: Invalid input is rejected on the server
- **GIVEN** `signInAction` is called with email "not-an-email" and an empty password
- **WHEN** it runs
- **THEN** the result has `validationErrors` for both fields
- **AND** `signInWithPassword` has not been called
- **AND** the form shows a field error for each field

#### Scenario: Successful sign-in
- **GIVEN** `signInWithPassword` resolves without error
- **WHEN** `signInAction` runs with valid input
- **THEN** `redirect` is called with `/`

#### Scenario: Wrong credentials
- **GIVEN** `signInWithPassword` returns error code `invalid_credentials`
- **WHEN** the form is submitted
- **THEN** a `role="alert"` element reads "Неверный адрес электронной почты или пароль."
- **AND** the password recovery offer is shown under it

#### Scenario: Email not confirmed
- **GIVEN** `signInWithPassword` returns error code `email_not_confirmed`
- **WHEN** the form is submitted
- **THEN** the alert reads "Сначала подтвердите адрес электронной почты: ссылка в письме, которое мы отправили."
- **AND** the password recovery offer is not shown

#### Scenario: Rate limited
- **GIVEN** `signInWithPassword` returns error code `over_request_rate_limit` or HTTP status 429
- **WHEN** the form is submitted
- **THEN** the alert reads "Слишком много попыток. Попробуйте через несколько минут."

#### Scenario: Supabase not configured
- **GIVEN** creating the server client throws `SupabaseConfigError`
- **WHEN** the form is submitted
- **THEN** the alert reads "Вход сейчас недоступен."

#### Scenario: Any other failure
- **GIVEN** `signInWithPassword` returns any other error, or the action result carries `serverError`
- **WHEN** the form is submitted
- **THEN** the alert reads "Что-то пошло не так. Попробуйте ещё раз."

#### Scenario: Captcha rejected
- **GIVEN** `signInWithPassword` returns error code `captcha_failed`
- **WHEN** the form is submitted
- **THEN** the alert reads the captcha failure message and the password recovery offer is not shown

### Requirement: Sign-up page (FR-3)
`/signup` SHALL render a sign-up form with a labelled email field, a labelled password field, a "Зарегистрироваться" submit button, and a link to `/login`. Below the form it SHALL render a "Зарегистрироваться через Google" button (google-sign-in FR-G1), separated from the form by the word "или". `/signup` SHALL show the google-sign-in notice above the Google button for its `error` parameter (`google-cancelled`, `google-failed`, `google-blocked`) and no alert for any other value.

#### Scenario: Sign-up page renders
- **GIVEN** the app is running
- **WHEN** a browser requests `/signup`
- **THEN** the page shows labelled "Электронная почта" and "Пароль" inputs, a button "Зарегистрироваться", and a link with `href` `/login`

#### Scenario: Google button on the sign-up page
- **GIVEN** the app is running
- **WHEN** a browser requests `/signup`
- **THEN** the page shows an enabled button "Зарегистрироваться через Google" below the sign-up form's "Зарегистрироваться" button

#### Scenario: Unknown error value
- **GIVEN** the app is running
- **WHEN** a browser requests `/signup?error=anything-else`
- **THEN** no alert is shown

### Requirement: Sign-up submission (FR-4)
The sign-up form SHALL call `signUpAction`. The action SHALL validate on the server against `signUpSchema` (a valid email, a password that meets the password rules of «Hardened password policy», and a non-empty captcha token). Valid input SHALL call Supabase `signUp` with the token as `captchaToken`; Auth's `captcha_failed` SHALL show the captcha failure message as a form-level message. Success SHALL replace the form with a "Проверьте почту" message naming the address, and the message SHALL be identical whether or not the address was already registered. A `weak_password` error SHALL show on the password field. Rate limit, missing config, other failures, and server errors SHALL show form-level messages.

#### Scenario: Short password is rejected on the server
- **GIVEN** `signUpAction` is called with a valid email and an 11-character password
- **WHEN** it runs
- **THEN** the result has a password `validationErrors` entry mentioning the 12-character minimum
- **AND** `signUp` has not been called

#### Scenario: Successful sign-up
- **GIVEN** `signUp` resolves without error
- **WHEN** the reader submits "reader@example.com" and a valid password
- **THEN** the form is replaced by a message containing "Проверьте почту" and "reader@example.com"

#### Scenario: Already-registered address
- **GIVEN** `signUp` resolves without error and returns a user with an empty `identities` array
- **WHEN** the form is submitted
- **THEN** the same "Проверьте почту" message is shown

#### Scenario: Weak password rejected by Supabase
- **GIVEN** `signUp` returns error code `weak_password`
- **WHEN** the form is submitted
- **THEN** the password field shows "Придумайте пароль надёжнее."

#### Scenario: Other sign-up failures
- **GIVEN** one of these:
  - `signUp` returns a rate-limit error;
  - creating the server client throws `SupabaseConfigError`;
  - `signUp` returns any other error, or the result carries `serverError`.
- **WHEN** the form is submitted
- **THEN** the alert reads, for each case in that order:
  - "Слишком много попыток. Попробуйте через несколько минут."
  - "Регистрация сейчас недоступна."
  - "Что-то пошло не так. Попробуйте ещё раз."

#### Scenario: Captcha rejected at sign-up
- **GIVEN** `signUp` returns error code `captcha_failed`
- **WHEN** the form is submitted
- **THEN** the alert reads the captcha failure message and no account results

### Requirement: Email confirmation route (FR-5)
`GET /auth/confirm` SHALL verify `token_hash` with Supabase `verifyOtp` when `type` is `email` or `recovery`.
- On success with `type=email` it SHALL set the session cookies and redirect with 303 to `/`.
- On success with `type=recovery` it SHALL set the session cookies and redirect with 303 to `/reset-password`.
- The `type` decides first, before the hash or the config is looked at. For `type=email`, any other `type`, or no `type`: a missing hash, a failed verification of an `email` link, or missing config SHALL redirect with 303 to `/login?error=confirm-failed`.
- For `type=recovery`: a missing hash, a failed verification, or missing config SHALL redirect with 303 to `/login?error=recovery-failed`.
- The handler SHALL read no redirect-target parameter.

`/login` SHALL show "Ссылка для подтверждения недействительна или устарела. Войдите или зарегистрируйтесь снова, чтобы получить новую ссылку." when `error=confirm-failed` is present (inside the sign-in form, as before), "Ссылка для восстановления недействительна или устарела. Введите адрес электронной почты и запросите новое письмо." with the password recovery offer when `error=recovery-failed` is present (password-recovery FR-3), the google-sign-in notice above the Google button for `google-cancelled`, `google-failed` and `google-blocked`, and no alert for any other value.

#### Scenario: Valid link
- **GIVEN** `verifyOtp` succeeds
- **WHEN** `GET /auth/confirm?token_hash=abc&type=email` is handled
- **THEN** the response is a 303 redirect to `/`

#### Scenario: Valid recovery link
- **GIVEN** `verifyOtp` succeeds
- **WHEN** `GET /auth/confirm?token_hash=abc&type=recovery` is handled
- **THEN** `verifyOtp` is called with `type` `recovery`
- **AND** the response is a 303 redirect to `/reset-password`

#### Scenario: Invalid link
- **GIVEN** any one of these, with a `type` that is not `recovery`:
  - the request has no `token_hash`;
  - the request has a `type` that is neither `email` nor `recovery`, or none;
  - `verifyOtp` returns an error for an `email` link;
  - the Supabase config is invalid.
- **WHEN** `/auth/confirm` is handled
- **THEN** the response is a 303 redirect to `/login?error=confirm-failed`
- **AND** `verifyOtp` is not called when the hash is missing or the type is neither `email` nor `recovery`

#### Scenario: Invalid recovery link
- **GIVEN** a `recovery` link with no `token_hash`, or `verifyOtp` returns an error for it, or the Supabase config is invalid
- **WHEN** `/auth/confirm?type=recovery` is handled
- **THEN** the response is a 303 redirect to `/login?error=recovery-failed`, whichever of the three it was (the type is read before the hash or the config)

#### Scenario: No open redirect
- **GIVEN** the request also carries `next=https://evil.example`
- **WHEN** `/auth/confirm` succeeds, for `type=email` or `type=recovery`
- **THEN** the redirect target is still `/` or `/reset-password`

#### Scenario: Confirm-failed message
- **GIVEN** the app is running
- **WHEN** a browser requests `/login?error=confirm-failed`
- **THEN** the confirm-failed message is shown in a `role="alert"` element

#### Scenario: Recovery-failed message
- **GIVEN** the app is running
- **WHEN** a browser requests `/login?error=recovery-failed`
- **THEN** the recovery-failed message is shown in a `role="alert"` element
- **AND** the password recovery offer is shown

#### Scenario: Google notice on the sign-in page
- **GIVEN** the app is running
- **WHEN** a browser requests `/login?error=google-failed`
- **THEN** "Не удалось войти через Google. Попробуйте ещё раз." is shown in a `role="alert"` element

### Requirement: Session refresh in the proxy (FR-6)
The proxy SHALL refresh the Supabase session on every request its matcher lets through. It SHALL call `getClaims()` through a server client that writes refreshed cookies to the forwarded request and the response. Every response the proxy returns SHALL carry the four security headers. A response that sets at least one session cookie SHALL carry `Cache-Control: private, no-store`. The refresh SHALL also report whether that same `getClaims()` call found a valid session, or that it couldn't tell (missing config, a retryable network or outage error, returned or thrown), using the same reading of the result as the page gate, so the proxy can gate routes (add-author-profiles FR-19) with no additional Supabase call.

#### Scenario: Refreshed cookie, headers, and no-store
- **GIVEN** the server client's `getClaims` triggers `setAll` with a refreshed cookie
- **WHEN** the proxy handles a request
- **THEN** the response carries that cookie, all four security headers, and `Cache-Control: private, no-store`

#### Scenario: No session
- **GIVEN** a request with no session cookies for a path outside `/account`
- **WHEN** the proxy handles it
- **THEN** the response carries all four security headers and sets no cookie
- **AND** the proxy adds no `Cache-Control: private, no-store`
- **AND** a signed-out request for `/account` is the exception: its redirect always carries `Cache-Control: private, no-store`, cookies or not, because it depends on the session (add-author-profiles FR-19)

#### Scenario: The refresh reports the session state
- **GIVEN** `getClaims` returns claims with a subject; returns no claims or a non-retryable error; or returns a retryable error (network, status 500 or above) or throws
- **WHEN** the session is refreshed
- **THEN** it reports signed-in, signed-out, or unknown respectively, and `getClaims` was called once

#### Scenario: Odd results
- **GIVEN** `getClaims` returns claims together with a retryable error, or claims without a non-empty string subject
- **WHEN** the session is refreshed
- **THEN** the first reports unknown and the second signed-out (the rules apply in order: retryable error, then subject, then signed-out)

#### Scenario: Missing config is unknown
- **GIVEN** the Supabase environment variables are missing
- **WHEN** the session is refreshed
- **THEN** it reports unknown and the request continues

### Requirement: Secrets and password handling (NFR-1)
Only the publishable key SHALL be used; no service-role or secret key is read.

The password SHALL NOT be:
- logged;
- stored in a Zustand store;
- put in a URL;
- returned in any action result;
- kept in React or hook state after a submission.

The action client's server-error handler SHALL never log or return the action input.

#### Scenario: No secret keys, no password logging, no input-retaining hook
- **GIVEN** the change is complete
- **WHEN** `src/` is searched for `service_role`, `SERVICE_ROLE`, `SUPABASE_SECRET`, for `console.*` calls referencing a password variable, and for imports of `useAction` in `src/features/auth`
- **THEN** there are no matches

#### Scenario: Server error does not echo input
- **GIVEN** an action whose body throws
- **WHEN** its result is inspected
- **THEN** `serverError` is the generic text and contains no part of the input

### Requirement: Accessible forms (NFR-3)
Every input SHALL have a visible `<label>` and the correct `autocomplete`: `email`, `current-password` on sign-in, and `new-password` on sign-up. A field error SHALL be linked to its input via `aria-describedby`, with `aria-invalid="true"` on the input. A form-level error SHALL be in a `role="alert"` element. The submit button SHALL be disabled while a submission is pending.

#### Scenario: Form accessibility wiring
- **GIVEN** either form
- **WHEN** it renders, and when a field error is shown
- **THEN** each input has its label and the expected `autocomplete`
- **AND** an input in error has `aria-invalid="true"` and an `aria-describedby` pointing at the error text
- **AND** a form error is in a `role="alert"` element
- **AND** the submit button is disabled while a submission is pending

### Requirement: Dependencies and token-only styles (NFR-4)
Relative to `main`, the change SHALL add exactly the runtime dependencies `@supabase/ssr`, `@supabase/supabase-js`, and `next-safe-action`, and no others. Components SHALL be styled only with existing design tokens and Tailwind utilities.

#### Scenario: Dependencies and colors
- **GIVEN** the change is complete
- **WHEN** `package.json` `dependencies` are diffed against `main` and the new component files are searched for hex, `rgb(`, `hsl(` literals and Tailwind arbitrary color values
- **THEN** exactly the three named dependencies are added and there are no color matches

### Requirement: Session-aware header (FR-7)
The root layout SHALL render a `<header>` with a link to `/` showing the site name, an "Наши авторы" link to `/authors` for every visitor, and a session part rendered on the server, inside a `<Suspense>` boundary, from the request's session cookies. The session part SHALL show a "Войти" link to `/login` when the request has no valid session, and a "Мастерская поэта" link to `/account` plus a "Выйти" button when it has one. When the session can't be checked (Supabase unreachable or failing, or its config missing), it SHALL show only the empty placeholder it shows while loading (add-author-profiles FR-20). The header SHALL NOT show the reader's email. No code in the browser SHALL read the session. The two navigation links come from add-author-profiles FR-3.

#### Scenario: Signed out
- **GIVEN** a request with no session cookies
- **WHEN** any page renders
- **THEN** the header shows the site-name link to `/`, a link "Наши авторы" with `href` `/authors`, and a link "Войти" with `href` `/login`
- **AND** there is no "Выйти" button and no "Мастерская поэта" link

#### Scenario: Signed in
- **GIVEN** a request whose session cookies hold a valid session for "reader@example.com"
- **WHEN** any page renders
- **THEN** the header shows "Наши авторы" (`/authors`), "Мастерская поэта" (`/account`), and a "Выйти" button, and no "Войти" link
- **AND** "reader@example.com" does not appear in the header

#### Scenario: Session check fails
- **GIVEN** the server's session check gets no claims or a non-retryable Supabase error (an expired or invalid token); an unreachable or failing Supabase is "Session check unavailable" below (add-author-profiles FR-20)
- **WHEN** the header renders
- **THEN** it shows the "Войти" link and "Наши авторы", and the page still renders

#### Scenario: Session check unavailable
- **GIVEN** the server's session check gets a retryable Supabase error (unreachable, or status 500 or above), a thrown error, or no Supabase config
- **WHEN** the header renders
- **THEN** it shows "Наши авторы" and the empty placeholder, with no "Войти", "Выйти", or "Мастерская поэта"
- **AND** the page still renders

#### Scenario: Pending session check
- **GIVEN** the session check has not resolved yet
- **WHEN** the header's Suspense fallback renders
- **THEN** neither "Войти", "Выйти", nor "Мастерская поэта" is present
- **AND** "Наши авторы" is present

### Requirement: Sign out from the header (FR-7a)
"Выйти" SHALL call `signOutAction`, which calls Supabase `signOut({ scope: "local" })`. On success the action SHALL refresh the server-rendered tree, so the header shows "Войти" without a full reload. On failure the header SHALL keep "Выйти" and show "Не удалось выйти. Попробуйте ещё раз." in a `role="alert"` element.

#### Scenario: Sign out
- **GIVEN** a signed-in header
- **WHEN** the reader clicks "Выйти" and Supabase `signOut` succeeds
- **THEN** the action called `signOut` with `scope: "local"` and refreshed the server-rendered tree
- **AND** the header then shows "Войти"

#### Scenario: Sign out fails
- **GIVEN** a signed-in header
- **WHEN** the reader clicks "Выйти" and `signOutAction` returns `{ ok: false }` or a `serverError`
- **THEN** "Выйти" is still shown
- **AND** an alert reads "Не удалось выйти. Попробуйте ещё раз."
- **AND** no refresh happened

### Requirement: Supabase configuration validation (FR-8)
`NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` SHALL be validated lazily on each client creation.
- The URL must use `https://`, or `http://` only for `localhost` / `127.0.0.1`.
- The key must be non-empty and contain no whitespace.

Invalid config SHALL raise `SupabaseConfigError` naming the variables, never their values. With invalid config:
- the proxy SHALL skip the refresh, log the variable names with `console.error`, and still return the security headers;
- the actions SHALL return the `unavailable` failure;
- the header SHALL show the signed-out state.

#### Scenario: Names only in the error
- **GIVEN** `NEXT_PUBLIC_SUPABASE_URL` is unset and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` is "  has space"
- **WHEN** the config is read
- **THEN** a `SupabaseConfigError` is thrown whose message names both variables and contains neither value

#### Scenario: URL scheme rule
- **GIVEN** `NEXT_PUBLIC_SUPABASE_URL` is `http://example.com`
- **WHEN** the config is read
- **THEN** a `SupabaseConfigError` naming `NEXT_PUBLIC_SUPABASE_URL` is thrown
- **AND** with `http://localhost:54321` no error is thrown

#### Scenario: Proxy with invalid config
- **GIVEN** Supabase config is invalid
- **WHEN** the proxy handles a request
- **THEN** the response carries all four security headers, `console.error` was called with a message naming the variables, and `getClaims` was not called

#### Scenario: Header with invalid config
- **GIVEN** Supabase config is invalid
- **WHEN** any page renders
- **THEN** the header shows the "Войти" link to `/login`

### Requirement: Rendering modes with a session-aware header (NFR-2)
`npm run build` SHALL succeed. Every route that renders the root layout and is not dynamic SHALL be partially prerendered: a static shell, with the header's session part streamed per request. Dynamic routes SHALL stay dynamic, and `/` SHALL keep its cache lifetimes (Revalidate 1m, Expire 1h).

#### Scenario: Build route table
- **GIVEN** the change is complete
- **WHEN** `npm run build` runs
- **THEN** `/`, `/login`, `/signup`, and `/_not-found` are listed as partially prerendered, `/api/revalidate` and `/auth/confirm` as dynamic, and `/` with Revalidate 1m and Expire 1h

### Requirement: Session-expired notice on sign-in (delete-poem FR-6)
When a write in the app found the session expired and sent the reader to `/login`, the sign-in page SHALL show «Сессия истекла. Войдите снова.» above the sign-in form in a `role="status"` element, once. The notice SHALL NOT appear when `/login` is opened any other way, and SHALL NOT change where a successful sign-in leads.

#### Scenario: Sent from an expired delete
- **GIVEN** an author whose session expired confirms a poem delete
- **WHEN** they land on `/login`
- **THEN** «Сессия истекла. Войдите снова.» is shown above the form in a `role="status"` element

#### Scenario: Only once
- **GIVEN** the notice is shown on `/login`
- **WHEN** the reader reloads the page, or leaves and returns with the browser's Back or Forward button
- **THEN** the notice is not shown again

#### Scenario: Plain visit
- **GIVEN** a signed-out visitor
- **WHEN** they open `/login` from the header link or by URL
- **THEN** no session-expired notice is shown

#### Scenario: Sign-in destination unchanged
- **GIVEN** the notice is shown
- **WHEN** the reader signs in successfully
- **THEN** they are redirected to `/`, as in FR-2

### Requirement: Sign-out asks to confirm while poem edits are unsaved (edit-poem FR-13)
While a poem's edit form or a collection's edit form holds unsaved changes or a save is sending (poem-management, edit-poem FR-13; collection-management, add-poem-collections FR-12), pressing the header's «Выйти» SHALL NOT call the sign-out at once; it SHALL open that form's dialog «Есть несохранённые изменения» in its sign-out form (text «Если выйти сейчас, изменения пропадут.», buttons «Продолжить редактирование» and «Выйти без сохранения»). The sign-out SHALL be called only after «Выйти без сохранения»; «Продолжить редактирование», the close button, and Escape SHALL close the dialog with no sign-out request. While the collection poems page holds an unsaved selection or a save is sending (collection-management, add-poems-to-collections FR-10), pressing «Выйти» SHALL open that page's dialog in its sign-out form instead (text «Сохранить выбранные произведения перед выходом?», buttons «Сохранить изменения», «Выйти без сохранения», and «Остаться»): the sign-out SHALL be called after «Выйти без сохранения», or after «Сохранить изменения» once the save succeeds; «Остаться», the close button, Escape, and a failed save SHALL close the dialog with no sign-out request. Pressed while a save is already sending, «Выйти» SHALL open the dialog waiting for that save, every button disabled, and sign out only once it succeeds (spec-clarify, 2026-11-07). At any other time «Выйти» SHALL behave as before (PR #168 review, 2026-11-03: confirm instead of refuse).

#### Scenario: Unsaved changes, author stays
- **GIVEN** a signed-in author on a changed poem or collection edit form
- **WHEN** they press «Выйти» and then «Продолжить редактирование»
- **THEN** no sign-out request is sent, the header still shows «Выйти», and the form still holds the changes

#### Scenario: Unsaved changes, author confirms
- **GIVEN** a signed-in author on a changed poem or collection edit form
- **WHEN** they press «Выйти» and then «Выйти без сохранения»
- **THEN** exactly one sign-out request is sent and they are signed out as before; the unsaved changes are lost

#### Scenario: Confirmed, but the sign-out fails
- **GIVEN** a signed-in author on a changed poem or collection edit form, and the sign-out fails
- **WHEN** they press «Выйти» and then «Выйти без сохранения»
- **THEN** the dialog closes, the sign-out failure shows as on any other page, they are still signed in, and the form still holds the changes

#### Scenario: No unsaved changes
- **GIVEN** a signed-in reader on any page, an edit page with an unchanged form included
- **WHEN** they press «Выйти»
- **THEN** they are signed out as before, with no dialog

#### Scenario: Collection poems page, save then sign out
- **GIVEN** a signed-in author on the collection poems page with a changed selection
- **WHEN** they press «Выйти» and then «Сохранить изменения», and the save succeeds
- **THEN** the selection is stored and exactly one sign-out request is sent

#### Scenario: Collection poems page, save fails
- **GIVEN** a signed-in author on the collection poems page with a changed selection and an unreachable database
- **WHEN** they press «Выйти» and then «Сохранить изменения»
- **THEN** no sign-out request is sent, the dialog closes, the page shows the save failure alert, and the selection is kept

### Requirement: Sign-in refused for a restricted account (admin-moderation FR-16)
When Supabase Auth refuses a sign-in because the account is blocked or banned, `signInAction` SHALL return a failure of its own kind `restricted`, and the form SHALL show one form-level message that says the account is blocked, and does not say why. Sign-in of a user who is not restricted SHALL be unchanged. Supabase's refusal of a refresh for such an account SHALL end the session the way an expired session ends (the proxy reads it as signed out).

#### Scenario: Blocked user signs in
- **GIVEN** `signInWithPassword` returns the Auth error for a banned user
- **WHEN** the form is submitted
- **THEN** a `role="alert"` element shows the blocked-account message and no redirect happens

#### Scenario: Banned refresh is read as signed out
- **GIVEN** a refresh that fails with the Auth error for a banned user
- **WHEN** the claims result is read by `readClaimsState`
- **THEN** the state is signed out, not unknown

#### Scenario: Wrong credentials stay generic
- **GIVEN** `signInWithPassword` returns `invalid_credentials`
- **WHEN** the form is submitted
- **THEN** the wrong-credentials message shows, unchanged

#### Scenario: Restricted session ends
- **GIVEN** a signed-in user whose account is then blocked
- **WHEN** their access token expires and the proxy tries to refresh
- **THEN** the refresh is refused and the request is treated as signed out

### Requirement: Banned email can't sign up (admin-moderation FR-17)
A sign-up whose trimmed, lower-cased email hashes into `public.banned_emails` SHALL be rejected by the Before User Created auth hook with one fixed error code, so no account is created and no confirmation email is sent. `signUpAction` SHALL map exactly that code to its `check-email` answer, so the response is the same for every address and does not reveal that one is banned; every other sign-up error SHALL keep its existing mapping. The hook SHALL allow the sign-up on any input it does not recognise and on any internal error, and SHALL NOT be executable by `anon`, `authenticated` or `public`.

#### Scenario: Banned address
- **GIVEN** the hash of an email is in `banned_emails`
- **WHEN** someone signs up with that email
- **THEN** no user is created, and the form still shows the check-email answer

#### Scenario: Other address
- **GIVEN** an address not in `banned_emails`
- **WHEN** someone signs up with it
- **THEN** the account is created as before

#### Scenario: Unexpected hook input
- **GIVEN** a hook event with no email field
- **WHEN** the hook runs
- **THEN** it allows the sign-up

#### Scenario: Hook internal error
- **GIVEN** the hook's lookup raises an error
- **WHEN** a sign-up runs
- **THEN** the sign-up is allowed

#### Scenario: Ordinary sign-up error is unchanged
- **GIVEN** `signUp` returns the existing weak-password error
- **WHEN** `signUpAction` runs
- **THEN** the weak-password message shows, not the `check-email` answer

### Requirement: Google hint on the password forms (password-recovery FR-14)
`/login` SHALL always show, directly under the Google button, the line «Регистрировались через Google? Войдите кнопкой «Войти через Google».», and `/signup` SHALL always show, directly under its Google button, the line «Уже регистрировались через Google? Нажмите «Зарегистрироваться через Google»: вы войдёте в тот же аккаунт.» Each line is static text: it SHALL NOT depend on the address or password typed, on a previous failure, or on anything read about an account, and no sign-in or sign-up answer SHALL say how an address was registered (owner, 2026-11-25; the answers stay identical for every address, FR-2 here and FR-4).

#### Scenario: Hint on a fresh sign-in page
- **GIVEN** the app is running
- **WHEN** a browser requests `/login`
- **THEN** the sign-in hint is shown directly under «Войти через Google»

#### Scenario: Hint on a fresh sign-up page
- **GIVEN** the app is running
- **WHEN** a browser requests `/signup`
- **THEN** the sign-up hint is shown directly under «Зарегистрироваться через Google»

#### Scenario: The hint does not depend on a failure
- **GIVEN** the sign-in form shows any failure, or none
- **WHEN** the page renders
- **THEN** the sign-in hint is shown unchanged

#### Scenario: Answers stay generic
- **GIVEN** an address that is tied to a Google account, and an address with no account
- **WHEN** each is used on the sign-in form with a wrong password, and on the sign-up form
- **THEN** the sign-in alert is the same wrong-credentials text for both, and the sign-up answer is the same check-email notice for both

### Requirement: Hardened password policy (pre-deploy-security-hardening FR-4)
Supabase Auth SHALL require reauthentication for a password change on a session older than 24 hours (`secure_password_change`), locally and hosted. The hosted plan (Free) has no leaked-password protection, so a new password (sign-up and recovery) SHALL have at least 12 characters (`MIN_PASSWORD_LENGTH`) and at least one lowercase Latin letter, one uppercase Latin letter, one digit and one special character from Supabase's set ``!@#$%^&*()_+-=[]{};'\:"|<>?,./`~``. Other characters, Cyrillic and spaces included, MAY appear besides these. The same rules SHALL apply in the app's schema, the local stack (`minimum_password_length`, `password_requirements`) and the hosted project. A short password SHALL show «Не менее 12 символов.»; a long enough password missing a required kind SHALL show «Добавьте строчную и заглавную латинские буквы, цифру и спецсимвол.» Sign-in SHALL keep accepting any password.

#### Scenario: Recovery still works with reauthentication on
- **GIVEN** `secure_password_change` is on
- **WHEN** a reader sets a new password from a fresh recovery link
- **THEN** the password changes

#### Scenario: Short password
- **GIVEN** the sign-up form
- **WHEN** a visitor signs up with an 11-character password
- **THEN** the field shows «Не менее 12 символов.» and no account is created

#### Scenario: A required kind of character is missing
- **GIVEN** the sign-up or new-password form
- **WHEN** a 12-character password lacks a lowercase letter, an uppercase letter, a digit or a special character
- **THEN** the field shows the composition message and Supabase is not called

#### Scenario: Existing weaker password
- **GIVEN** an account with an 8-character password
- **WHEN** its owner signs in
- **THEN** the sign-in succeeds

### Requirement: Sign-in and sign-up pages are for guests (guest-only-auth-pages FR-1, NFR-1)
The proxy SHALL redirect a signed-in page request for `/login` or `/signup` to `/` with HTTP 307, before any page renders. A page request is a GET or HEAD without a `Next-Action` header. Signed-out requests, requests whose session state is unknown, and other methods (Server Action calls included, so a sign-in or sign-up submit is never interrupted) SHALL pass through. The redirect SHALL carry the session refresh's cookies, the four security headers, and `Cache-Control: private, no-store`, and SHALL NOT carry the request's query string or any return-to parameter. `/reset-password`, `/auth/confirm` and `/auth/callback` SHALL NOT be redirected. The query SHALL NOT exempt a signed-in request: a reader whose recovery session is no longer fresh, or who opens a dead recovery link, is sent to `/login?error=recovery-failed` (password-recovery FR-3, FR-4) and from there to `/`; the offer of a new letter is for guests. The decision SHALL use the session state the refresh already reports (auth FR-6), with no extra Supabase call (guest-only-auth-pages NFR-1).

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

#### Scenario: No query opens a guest page to a signed-in reader
- **GIVEN** signed-in GET requests for `/login?error=recovery-failed`, `/login/?error=recovery-failed` and `/signup?error=google-failed`
- **WHEN** the proxy handles them
- **THEN** each is redirected to `/` with no query string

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

