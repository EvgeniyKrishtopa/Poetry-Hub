# Test Plan

One row per acceptance criterion. Scenarios of a MODIFIED requirement that did not change keep their existing tests and are listed once per requirement as "existing". Levels: unit, integration (local stack or database), end-to-end (real browser or a running server).

| Requirement | Tests | Level |
| --- | --- | --- |
| FR-1 password sign-in cookies | signed-in browser: cookie attributes, `document.cookie` holds no `sb-*` | end-to-end |
| FR-1 refresh by the proxy | session refresh writes the options on rewritten cookies | unit |
| FR-1 Google still works | manual run through Google | end-to-end |
| FR-1 production build | cookie options with `NODE_ENV` production and not; both server clients pass them | unit |
| FR-2 page response | proxy sets the four directives, no `script-src` | unit |
| FR-2 invalid configuration | proxy without a Supabase URL keeps the rest and answers | unit |
| FR-2 Google under the policy | manual run, no violation in the console | end-to-end |
| FR-3 stolen password session | action refuses; no allowance, no `updateUser` | unit |
| FR-3 recovery session | action changes the password and redirects | unit |
| FR-3 window passed | action answers link-expired for a stale entry | unit |
| password-recovery FR-4 signed in by link | real recovery link opens the form | end-to-end |
| password-recovery FR-4 password or Google session | page redirects; predicate per method | unit |
| password-recovery FR-4 too old | predicate at the window's edge; page redirects | unit |
| password-recovery FR-4 claims missing or malformed | `not-recovery`; session stays signed in | unit |
| password-recovery FR-4 signed out, blocked, check unavailable, done notice | existing | unit |
| password-recovery FR-2 captcha rejected | `captcha_failed` answers the captcha message, any address | unit |
| password-recovery FR-2 password never reaches the action | action receives address and token only | unit |
| password-recovery FR-2 other scenarios | existing, with a token added to inputs | unit |
| FR-13 password change refused | one line for a refused session, none for an unavailable check | unit |
| auth FR-4 reauthentication on | recovery on the local stack with `secure_password_change` | integration |
| auth FR-4 short password, missing kind of character | schema and messages: 11 characters, each missing kind, Cyrillic letters | unit |
| auth FR-4 existing shorter password | sign-in schema accepts 8 characters | unit |
| auth FR-2 captcha rejected | message shown, no recovery offer | unit |
| auth FR-4 sign-up captcha rejected | message shown, no account | unit |
| auth FR-2, FR-4 other scenarios | existing, with a token added to inputs | unit |
| FR-5 widget cannot run | server-rendered notice; script load failure | unit |
| FR-5 expired token | control disabled until a new token | unit |
| FR-5 no token | each auth action refuses without calling Supabase | unit |
| FR-5 rejected token | each of the three flows shows the captcha notice | unit |
| FR-5 second attempt | widget reset; recovery offer sends a new token | unit |
| FR-5 direct API call | manual: password grant, sign-up and recovery without a token against the local stack (task 4.5) | integration |
| FR-5 Google sign-in | manual: Google sign-in with captcha on; refresh checked on a password session (task 4.5; Google refresh deferred) | end-to-end |
| FR-6 dialog closed | widget not mounted until the dialog opens | unit |
| FR-6 valid token | one Telegram send | unit |
| FR-6 missing or rejected token | no send, values kept | unit |
| FR-6 verifier unavailable | no secret, network failure: no send | unit |
| FR-6 honeypot | answers sent; neither call made, with and without a token | unit |
| FR-7 enrol | enrolment by hand with an authenticator, lands on `/admin` | end-to-end |
| FR-7 wrong code | failure shown, session unchanged | unit |
| FR-7 abandoned enrolment | unverified factor removed before enrolling | unit |
| FR-7 not an admin | not-found screen | unit |
| FR-7 too many codes | sixth call refused, no verification call | unit |
| FR-7 limit scope | five allowed, sixth refused | integration |
| FR-8 password only | each admin page redirects, no admin data | unit |
| FR-8 correct code | seeded admin enters the code and sees the list | end-to-end |
| FR-8 already verified | `/admin/verify` redirects to `/admin` | unit |
| FR-8 controls at aal1 | no controls, header link shown | unit |
| admin-moderation FR-2 without the second factor | redirect to `/admin/verify` | unit |
| admin-moderation FR-2 other scenarios | existing | unit |
| home-curation FR-8 without the second factor | no add-to-home control | unit |
| home-curation FR-8 other scenarios | existing, admin at `aal2` | unit |
| FR-8 trail on `/admin/verify` | each of the three trail scenarios | unit |
| FR-9 admin function at aal1 | every `admin_*` raises 42501 | integration |
| FR-9 admin function at aal2 | existing admin tests with `aal2` claims | integration |
| FR-9 Storage delete at aal1 | policy refuses | integration |
| FR-9 is_admin at aal1 | answers true; `may_moderate_author` false | integration |
| FR-9 only an admin can get a factor | pgTAP: insert refused for a non-admin, allowed for an admin; manual: a reader's enrolment through Auth fails | integration |
| FR-10 JPEG with GPS | re-encode drops EXIF; upload receives that body | unit |
| FR-10 GPS on the stack | stored object has no EXIF | end-to-end |
| FR-10 rotated photo | pixels upright, no orientation tag | unit |
| FR-10 trailing payload | bytes gone, type kept | unit |
| FR-10 broken file, too many pixels, output too large | failure value, nothing uploaded | unit |
| FR-10 small file, huge in memory | a 16-bit image over the decoded-bytes cap is refused | unit |
| FR-11 direct upload past the cap | the trigger refuses at each bucket's cap | integration |
| FR-11 parallel uploads | the folder holds at most the cap | integration |
| FR-11 resumable upload or signed URL | any operation but the plain upload is refused | integration |
| FR-11 another author's folder | the policy refuses, full or not | integration |
| FR-11 below the cap | replacement succeeds | integration |
| FR-11 refusal in the app | upload refusal maps to the save failure | unit |
| FR-11 parallel burst | measured count on the local stack | integration |
| FR-12 server error | real event from a test DSN, checked for cookies and addresses | end-to-end |
| FR-12 action throw | reported once, no input | unit |
| FR-12 browser URL query | scrubbing removes queries, headers, user, bodies | unit |
| FR-12 message holding reader data | each kind of data masked, programmer text kept, length cut | unit |
| FR-12 not configured | no DSN, nothing sent, build passes | unit |
| FR-13 wrong password | one exact line, no address | unit |
| FR-13 captcha and rate-limit refusals | one line each for auth, contact, admin code | unit |
| FR-13 admin refusal | one line on 42501 | unit |
| FR-14 missing or extra migration | comparison fails naming it | unit |
| FR-14 unregistered hook, other settings | each mismatch fails | unit |
| FR-14 Site URL differs | comparison fails naming it | unit |
| FR-14 correct project | exit zero | unit |
| FR-14 seeded account | fails | unit |
| FR-14 other linked project | fails before comparing | unit |
| FR-14 no token | script exits non-zero, prints no body | integration |
| FR-14 real project | owner runs it before the deploy | end-to-end |
| FR-15 no framework header | config value; response of a production build | unit, end-to-end |
| FR-16 real account present | seed aborts, nothing inserted | integration |
| FR-16 fresh database | `db reset` loads the seed | integration |
| FR-17 pull request finding, main branch | manual check on a real pull request | end-to-end |
| FR-17 CI without secrets | workflows reference no secret | unit |
| FR-18 error with message and digest | neither shown, no «Код ошибки», icon hidden from screen readers | unit |
| FR-18 error without digest | no «Код ошибки»; the same message, icon and button | unit |
| FR-18 root layout error with a digest | the same screen without a code | unit |
| FR-18 production build | a page that throws shows the message and no code | end-to-end |
| FR-19 server reporter | `reportServerFailure` logs the line and hands on an `Error` named `HandledFailure`, the line as its message, no `cause`; a throwing `after()` neither fails the call nor drops the capture | unit |
| FR-19 delivery in a cache scope and at build | probe on a production build with the fake tracker: `after()` inside `"use cache"` during a request and a stale refresh, a report during build prerender; the page and the build stay green (task 9.1) | end-to-end |
| FR-19 which Supabase failure kinds are sent | the exhaustive record and its function, per kind and per client; each database helper and read reports once per sent kind (schema failures included) and not for a kept kind | unit |
| FR-19 database failure classified unknown | the poem write reports its line once and answers the existing failure; on a production build the event's message is the masked line | unit, end-to-end |
| FR-19 Supabase unreachable for a cached read | the poems read reports once per run; requested twice before the entry goes stale, one event for the poems read and both responses unavailable; after it goes stale, the refresh sends again | unit, end-to-end |
| FR-19 public read with a refused key | `unauthenticated` on the cookie-less client reports once per failing read, on the reader's client not at all; the page shows its unavailable state | unit, end-to-end |
| FR-19 external service refuses the secret | a Telegram 401 on a contact send reports once; the masked message keeps `reason=` and `status=` and holds no submitted value | unit, end-to-end |
| FR-19 recovery request over Supabase's email send limit | answers sent, writes the `rate-limited` line, reports once | unit |
| FR-19 expected refusal | a restricted write, a reached limit of the app's own and a rejected captcha write their existing line and report nothing | unit, end-to-end |
| FR-19 other expected outcomes | a Google cancel, a blocked account, a confirmation or recovery link refused with a 4xx other than 429, a Google callback `error`, missing code or code refused with a 4xx, rejected board or form input without a session, and a schema refusal of an action's input report nothing | unit |
| FR-19 auth form outage | each of the five auth actions reports an Auth 503 once; wrong credentials report nothing | unit |
| FR-19 admin call by a non-admin | `42501` for a non-admin writes the plain `[admin]` line and the `admin-refused` line and reports nothing | unit |
| FR-19 proxy cannot check the session | the proxy's refresh logs its line and reports nothing; on a production build a signed-in render sends one session event and none from the proxy | unit, end-to-end |
| FR-19 session check once per request | `getSessionState` wrapped in `cache()` (checked with `cache` mocked); a returned and a thrown outage each report once; a signed-in and a signed-out session report nothing | unit |
| FR-19 one failure sent once | a line that follows a DAL decision is not reported again (`send-warning` case not recorded after `markWarned`); a line in no category stays plain (`send-action-notice` `no-address`) | unit |
| FR-19 other server sites | each site of task 9.4 reports its line once: Contentful reads (a missing home banner or greeting keeps its plain line), the contact action, admin notices, the tag expiries, poem write mismatches, the input rejections, confirmation and recovery link outages (thrown, or returned with no status, 5xx or 429), Google sign-in failures and a missing Supabase configuration there, Supabase's 429 on the auth forms, the metadata builders, the image re-encode, the revalidation secret and the site address | unit |
| FR-19 line format | folded sites write `key=value` with no JSON or double quotes, and the masked message keeps the reason and status; database lines carry the failure kind | unit |
| FR-19 rejected action call while online | the browser reporter logs the line and captures once with the error's name and masked message and no form value; each call site's rejection test asserts one call and its existing failure state; on a production build the event arrives | unit, end-to-end |
| FR-19 rejected action call while offline | the line is logged and nothing is captured; on a production build no event arrives | unit, end-to-end |
| FR-19 not configured, handled failure | without a DSN both reporters log the same line and send nothing | unit |
| NFR-1 | `npm run deps:audit` passes with no unused entry | integration |
| NFR-2 | log, event and script-output assertions in the FR-6, FR-7, FR-12, FR-13, FR-14, FR-19 tests; the production-build events of tasks 9.5 and 10.2 hold no reader data | unit, end-to-end |
| NFR-3 | secrets read only in server-only modules (boundary test); no token in the repository | unit |
| NFR-4 | pgTAP: search path and execute grants of every new function | integration |
| NFR-5 | review of the Deploy checklist and ADRs | end-to-end |
| NFR-6 | component tests by role and label; tokens-only check; look checked against the design | unit |
| NFR-7 | recorded scenarios pass with the test keys and seeded factor | end-to-end |
| NFR-8 | build output keeps the routes partially prerendered | integration |
| NFR-9 | banned-account wrong-password result recorded | integration |
