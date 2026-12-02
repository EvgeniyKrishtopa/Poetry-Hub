# Design

## Context

See `proposal.md`, Why. Facts the design rests on:

- Both `createServerClient` calls (`shared/lib/supabase/server.ts`, `session.ts`) use the library defaults, `httpOnly: false` included. No browser Supabase client exists.
- Every sign-in, sign-up and recovery request reaches Supabase Auth from a Server Action, so Auth's per-IP limits see one IP (ADR 0003).
- `updatePasswordAction` and `ResetPasswordContent` accept any signed-in session.
- `assert_admin()` calls `is_admin()`; two Storage policies for admins and `may_moderate_author()` call `is_admin()` directly.
- `uploadIllustration` and `replacePhoto` store the file's bytes unchanged.
- Verified in the Supabase sources and docs (context7): `@supabase/ssr` spreads `cookieOptions` over its defaults for every auth cookie write, chunks and removals included; `POST /verify` issues a session with `amr` `otp` for every type; `PUT /user` answers `insufficient_aal` for a password change at `aal1` when a factor is verified; captcha guards `/signup`, `/recover`, `/otp`, `/resend` and the `password` grant, not the `refresh_token` or `pkce` grants and not `/verify`.

## Goals / Non-Goals

**Goals:** close each finding with the smallest mechanism; every check that matters is enforced below the app (Supabase Auth or Postgres) where it can be; everything the app adds fails closed.

**Non-Goals:** the post-deploy list; a general permissions model; a captcha or logging abstraction over more than one provider.

## Decisions

### D1. One source of cookie options

A function in `shared/lib/supabase/` returns `{ httpOnly: true, sameSite: "lax", secure: NODE_ENV === "production" }`; both server clients pass it as `cookieOptions`. Alternative, editing options inside `setAll`, rejected: two copies that can drift.

### D2. CSP built in the proxy

The proxy sets `Content-Security-Policy` together with `SECURITY_HEADERS`; the value is built per request, not part of that static map: `object-src 'none'; base-uri 'none'; frame-ancestors 'none'; form-action 'self' <Supabase origin> https://accounts.google.com`. The origin comes from `getSupabaseConfig().url`; on an invalid config the policy omits it and keeps the rest, since the proxy never throws. No `script-src`, `frame-src` or `connect-src`, so Turnstile and Sentry need no allowance yet. `form-action` is checked by hand with JavaScript on (the sign-in forms need it), because Chrome applies it to the redirects after a form post. Alternative, `headers()` in `next.config.ts`, rejected: a second place for security headers.

### D3. What counts as a recovery session

`readClaimsState` stays the one reading of a session (ADR 0006): the signed-in variant of `ClaimsState` gains `aal` and `amr`, parsed there, so no feature reads the claims a second time and an outage keeps one meaning (`unknown`). A missing or malformed `amr` or `aal` never changes the state: the session stays signed in, `amr` parses as empty (not a recovery session) and `aal` as `aal1` (no second factor). A pure function in `auth/model/` reads that `amr`: true when an entry with method `otp` or `recovery` has a timestamp no older than `RECOVERY_SESSION_WINDOW_SECONDS` (900). A server-only DAL function feeds it from `getSessionState()` and answers `recovery | not-recovery | unknown`; it is read by `ResetPasswordContent` and `updatePasswordAction`. The check covers the session step too (signed out is `not-recovery`), so the action and the page read the session once. The action's order becomes: schema, recovery check, allowance, update, sign-out. `not-recovery` answers the existing `link-expired` failure (the page redirects to `/login?error=recovery-failed`); `unknown` fails closed as `unavailable`.

Alternatives: an app-set marker cookie at `/auth/confirm` (a new signing secret, rejected); a table of recovery session ids written by a function (any session could call it, rejected). The residual: an email-confirmation session also carries `otp` (accepted, proposal Decisions).

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as App server
    participant S as Supabase
    B->>N: GET /auth/confirm (recovery)
    N->>S: verifyOtp
    alt link refused
        N-->>B: 303 /login?error=recovery-failed
    else verified
        N-->>B: cookies, 303 /reset-password
    end
    B->>N: save new password
    N->>S: getClaims
    alt unknown
        N-->>B: unavailable
    else not a recent recovery session
        N-->>B: link-expired
    else recovery session
        N->>S: allowance, updateUser, global sign-out
        N-->>B: redirect to done notice, or the update failure
    end
```

This check bounds the app's path only. `secure_password_change = true` makes Supabase ask for reauthentication for sessions older than 24 hours; "require current password" closes the rest and skips recovery sessions: it is turned on in the hosted project whenever the dashboard offers it, and in `config.toml` only if the CLI supports it.

### D4. Password policy

`secure_password_change = true` in `config.toml` and hosted. The plan is Free, without leaked-password protection, so the owner chose (2026-11-28) length and composition rules: `MIN_PASSWORD_LENGTH` 8 → 12, plus one lowercase, one uppercase, one digit and one symbol, in the schema, in `config.toml` (`minimum_password_length`, `password_requirements = "lower_upper_letters_digits_symbols"`) and hosted. The app uses Supabase's own character sets, so the form and Auth cannot disagree. Sign-in's schema enforces none of it, so no existing password is locked out. See `docs/decisions/0028`.

### D5. Turnstile: one widget, two verifiers

- Server-side: `shared/lib/turnstile/` (every module `import "server-only"`), shaped like `shared/lib/telegram/`: lazy config validation of `TURNSTILE_SECRET_KEY`, a `siteverify` call answering `{ ok: true } | { ok: false, reason }`, never throwing, never logging the token or secret. Used by `contact.actions.ts` only.
- Client: one widget component in `shared/ui/` reading `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, loading Cloudflare's script, writing the token into the form and exposing a reset. It mounts only when its form is in use: `Dialog` always renders its children and the footer puts `ContactDialog` on every page, so the contact widget mounts when the dialog opens, never before.
- A token is single-use and short-lived, so the widget resets after every submission, successful or not. The submit control and the recovery offer are disabled until a token exists; the recovery request takes its own fresh token.
- Auth forms pass the token as `options.captchaToken` to `signInWithPassword`, `signUp` and `resetPasswordForEmail`; the app does not verify it itself (a token can be verified once). The auth action schemas require a non-empty token, so a tokenless call is refused before Supabase. The contact schema leaves the token optional: the action checks it after the honeypot, so a bot that fills the hidden field still gets «sent».
- New failure kind `captcha` for Auth's `captcha_failed`. The recovery request shows it too: Auth checks the captcha before it looks up any address, so this extends the non-`sent` answers of ADR 0021 without revealing one.
- Contact order: honeypot, then `siteverify`, then Telegram. A missing secret or an unreachable verifier refuses the send.
- Local: Cloudflare's published test keys; the test secret is written in `config.toml` `[auth.captcha]`, which configures the local stack only.

```mermaid
sequenceDiagram
    participant B as Browser widget
    participant C as Cloudflare
    participant A as Action
    participant S as Supabase Auth
    B->>C: challenge
    C-->>B: token
    B->>A: sign-in, sign-up or recovery + token
    alt no token
        A-->>B: validation refusal, Supabase not called
    else
        A->>S: call with captchaToken
        S->>C: siteverify
        alt rejected
            S-->>A: captcha_failed
            A-->>B: captcha notice
        else accepted
            S-->>A: usual answer
            A-->>B: usual result
        end
    end
    B->>C: reset, new token (the recovery offer uses this one)
```

```mermaid
sequenceDiagram
    participant B as Contact dialog
    participant A as contact action
    participant C as Cloudflare siteverify
    participant T as Telegram
    B->>A: fields + token
    alt honeypot filled
        A-->>B: sent (nothing called)
    else
        A->>C: verify token
        alt rejected, unreachable, or no secret
            A-->>B: failed, input kept
        else accepted
            A->>T: send
            A-->>B: sent or failed
        end
    end
```

Alternative, an app-level per-IP limiter, rejected: needs a trusted client IP and storage the publishable key cannot protect; the Firewall rule does it at the edge.

### D6. Admin second factor inside `features/admin`

- `AdminAccess` gains `needs-second-factor`: `is_admin()` true and the session's `aal` (from `ClaimsState`, D3, passed in by the caller through auth's public API) is not `aal2`. An `unknown` session stays `unavailable`, never `needs-second-factor`. `docs/architecture.md`'s list of what admin takes from auth is updated if it grows. Every admin page redirects that answer to `/admin/verify`. The header link still shows (it leads there); delete and add-to-home controls do not.
- `/admin/verify` is gated like the other admin pages. With no verified factor it offers enrolment, otherwise code entry. Enrolment starts by an action, never on render, and first removes an unfinished (unverified) factor. The QR code and the secret reach the admin's browser only and are never logged. `challengeAndVerify` writes the `aal2` cookies through the server client, then redirects to `/admin`.
- Migration: `assert_admin()` also requires `(auth.jwt() ->> 'aal') = 'aal2'`; the two admin Storage policies on `poem-illustrations` and `may_moderate_author()` require it too, otherwise an `aal1` admin session could still delete files and would be offered controls that fail. `is_admin()` is unchanged.
- Admin actions at `aal1` get `42501`, already shown as `forbidden`.
- Only an admin can get a factor (added after the deep review, owner 2026-11-28): Auth lets any account enrol, and a factor blocks password recovery. A `before insert` trigger on `auth.mfa_factors`, calling a `public` `security definer` function, refuses a user who is not in `public.admins`. Alternatives: switching hosted enrolment off between admin enrolments (a manual step that can be forgotten) and only documenting the risk, both rejected.
- Code attempts through the app are limited per account by a new `consume_write_allowance` scope `totp_verify` (5 per minute) before `challengeAndVerify`, failing closed. It bounds the app's path only: a holder of an `aal1` token can call Supabase's verify endpoint directly, and Supabase's own limit there is per IP. That residual goes into ADR 0025, with whether the hosted plan offers the MFA Verification Attempt hook.
- Scenarios compute codes with `node:crypto`; no new dependency.

```mermaid
sequenceDiagram
    participant B as Admin browser
    participant N as App server
    participant S as Supabase
    B->>N: GET /admin or /admin/verify
    N->>S: getClaims, is_admin
    alt signed out
        N-->>B: redirect /login
    else unreadable
        N-->>B: service unavailable
    else not an admin
        N-->>B: not-found screen
    else aal2
        N-->>B: admin page (/admin/verify redirects to /admin)
    else aal1
        N-->>B: /admin/verify
    end
    opt no verified factor
        B->>N: start enrolment
        N->>S: remove unverified factor, enroll
        alt failure
            N-->>B: failure
        else
            N-->>B: QR code and secret (never logged)
        end
    end
    B->>N: code
    N->>S: totp_verify allowance, challengeAndVerify
    alt refused by the limit, wrong code, or outage
        N-->>B: failure, session stays aal1
    else verified
        N-->>B: aal2 cookies, redirect /admin
    end
```

Alternative, MFA in `features/auth`, rejected: only the admin is offered it.

### D7. Re-encode on the server with `sharp`

A server-only module in `shared/lib/image-file/` takes the file and its sniffed type and returns `{ ok: true, body } | { ok: false, reason }`: apply EXIF orientation, encode PNG as PNG and JPEG as JPEG, keep no metadata, cap input at 50 million pixels and at 200 million decoded bytes, named constants (decompression bombs: in group 6's review a 582 KB 16-bit PNG of 49 million pixels took about 415 MB of memory; every 8-bit image within the pixel cap fits the byte cap). `replacePhoto` and `uploadIllustration` upload its output. A file `sharp` cannot decode answers the existing invalid-file failure; an output above the bucket's size limit answers the existing too-large failure; nothing is stored in either case. Alternative, stripping EXIF segments by hand, rejected: it keeps polyglot tails.

### D8. Cap objects with a trigger on the object row

An `after insert` trigger on `storage.objects`, for the two upload buckets, calls a `public` `security definer` function that takes a per-folder `pg_advisory_xact_lock` (ADR 0009, 0014), counts the folder's objects and raises `42501` above the cap. Author photos: at most 3. Illustrations: at most the author's poem count plus 2. One image per place, and two spares: the incoming file of a replacement (the app uploads before it removes the old one) and a file whose removal failed. The insert policies do not change.

Why not the policy, as first designed: checked in task 6.4, Storage evaluates the insert policy in a trial insert as the user and rolls it back, then writes the row as `service_role` in another transaction, and it checks no policy at all for an upload through a signed URL. Measured at a cap of 5: a burst of 100 stored 46, and 20 signed URLs issued beforehand stored 20. A trigger runs in the writing transaction whatever the role, and held 5 in every case.

`after`, not `before`: the row has passed RLS by then, so an upload into another author's folder is refused by the policy and learns nothing about how full it is (ADR 0005). The function is executable by no client role. The count cannot be reached as an RPC.

Unfinished uploads (found in group 6's review): a resumable upload holds bytes before any object row exists; 10 half-sent ones put about 10 MB on disk with no object listed. The trigger cannot see them. A restrictive insert policy therefore lets only `storage.allow_only_operation('object.upload')`, the plain upload the app uses, add to the two buckets: resumable uploads and signed upload URLs are refused at their start. The S3 protocol, whose multipart uploads are the same case, is turned off (`config.toml`, Deploy checklist).

This reverses ADR 0009 Decision 6 (and 0010's closing line) that uploads are not counted, so group 6 writes ADR `0026` amending both, and recording the concurrency result. Alternative, a scheduled cleanup, rejected: needs a scheduler and a privileged key. Alternative, a server-only upload path (ADR 0009's suggestion), rejected: needs a secret key.

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as Action
    participant S as Storage
    B->>A: image
    alt cannot decode, too many pixels, or output too large
        A-->>B: invalid-file or too-large failure
    else re-encoded
        A->>S: upload
        alt folder at its cap
            S-->>A: refusal from the cap trigger
            A-->>B: save failure, nothing changed
        else stored
            S-->>A: path
            A-->>B: row updated
        end
    end
```

### D9. Observability

- `shared/lib/security-log/`: one server-only function that writes one JSON line `{ "kind": "security", "event", "source" }` with `console.warn`; events are a closed union: `sign-in-failed`, `captcha-refused`, `rate-limited`, `admin-refused`, `password-change-refused` (added in group 3's review, 2026-11-28). No free-text field, so no input can reach it.
- Sentry (owner's choice): `src/instrumentation.ts`, `src/instrumentation-client.ts`, DSN from `NEXT_PUBLIC_SENTRY_DSN`; unset means off. Errors only: tracing and Session Replay stay off.
- Server Actions never reach Next's `onRequestError`: `createActionClient`'s `handleServerError` swallows the throw. A server-only reporter in `shared/lib/error-reporting/` (a no-op without a DSN) is called from there. Render errors caught by `app/error.tsx` are reported from it, and a `global-error.tsx` does the same for the root layout; both skip an error with a `digest`, which the server has already reported (group 7 review).
- Scrubbing (changed in group 7: SDK 11 has no `sendDefaultPii` and collects by default): every `dataCollection` category off, and a `beforeSend` that rebuilds the event from an allow list, so cookies, headers, user, request bodies, query strings (`/auth/confirm` carries a token hash) and breadcrumbs are never copied; the error's name and stack stay. The exception message is sent masked (owner, 2026-11-30, replacing "no message"): emails, query parameters, long identifiers and tokens, IP addresses, quoted text and Cyrillic text become placeholders, and it is cut to 500 characters. No `withSentryConfig` (ADR 0029). "Prevent storing IP addresses" is switched on in the Sentry project (Deploy checklist), since the app cannot strip what the service adds on receipt.
- Failures the app catches and answers as values reach neither hook: D11 (groups 9 and 10).

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as App server
    participant E as Error tracker
    alt no DSN
        N->>N: log only
    else configured
        B->>E: scrubbed browser error
        N->>E: scrubbed server or action error
        alt tracker unreachable
            E--xN: dropped, the request is unaffected
        end
    end
```

### D10. Hosted check script

`scripts/check-hosted-config.mjs` with a pure comparison module beside it. Reads `SUPABASE_ACCESS_TOKEN`, `SUPABASE_PROJECT_REF` and the expected site address from the shell. Runs `supabase migration list --linked`, reads `GET /v1/projects/{ref}/config/auth`, and exits non-zero listing each mismatch. It checks the minimum length of 12 and the required characters (D4). The Site URL (added 2026-12-01, owner), Redirect URLs and migrations are compared for equality. The linked project is read the way the CLI reads it: `SUPABASE_PROJECT_ID`, else `supabase/.temp/project-ref`. The site address comes from `EXPECTED_SITE_URL`, an `https` address. Anything unreadable or unparseable is a failure, never a pass.

Two guards: it fails when the CLI's linked project differs from `SUPABASE_PROJECT_REF`, so migrations and settings are read from one project; and it fails when the hosted project holds any `example.test` account (one read-only count through the Management API), so a seeded admin, whose password and TOTP secret are public, cannot pass the gate. The comparison module and its tests live under `scripts/`, and `vitest.config.mts` includes `scripts/tests/**` so CI runs them.

```mermaid
sequenceDiagram
    participant D as Developer script
    participant C as Supabase CLI
    participant M as Management API
    D->>D: token, ref, linked ref match
    alt missing or different
        D-->>D: fail
    else
        D->>C: migration list --linked
        D->>M: auth config, account count
        alt error, unreadable, or mismatch
            D-->>D: list names, exit non-zero
        else all match
            D-->>D: exit zero
        end
    end
``` The response holds SMTP and captcha secrets, so only the checked field names and expected values are printed. Field names are confirmed in the Management API reference before coding.

### D11. Handled failures reach the tracker (groups 9 and 10, owner 2026-11-30)

After group 7 only throws reached Sentry. Most failures are caught and answered as values (`{ ok: false, … }`) so a reader sees a message instead of an error screen; they reached only a `console.error` line (about 44 server sites and 20 browser catches, counted on 2026-11-30). The owner chose to send them, service outages included, except the proxy's.

- **Server reporter.** `reportServerFailure(line)` in `shared/lib/error-reporting/`, server-only and exported from its index: it writes `console.error(line)`, then, with a DSN, hands `reportServerError` an `Error` whose message is the line and whose `name` is `HandledFailure`, so the issue list tells handled failures from throws. An `Error` built from the line, not the caught value: a PostgREST error is a plain `{ code, status }` object, which the tracker shows as "Object captured as exception", and a caught value's message may quote row values, while each feature's line was written to hold none. The caught value is not attached as `cause` either: the tracker would send its message. The event still passes FR-12's scrubbing and masking.
- **Repeats are sent** (owner, 2026-12-01, found by the 9.1 probe). The SDK's default `Dedupe` integration drops an event identical to the previous one, so a failure that repeated, such as a stale cached read failing again, arrived once. The server switches it off; the browser keeps it.
- **What a stranger can trigger is not sent** (owner, 2026-12-01, found by the deep review). The Google callback address is open to anyone, so its `error` parameter, a missing code and a code Supabase refuses with a 4xx stay log lines; an exchange outage, a throw and a failed start are sent. The board's and the collection form's rejected input is sent only after the session check finds a signed-in caller; the actions answer as before.
- **Auth form outages** (added by defect fix). The five auth actions log and send an Auth outage (no status, 0 or 5xx), which had no line before and so was missed by the sweep.
- **What a line holds.** The area, the operation and the failure kind, in the line itself. Sites that today log the reason as a second argument (the contact action, the Contentful reads, the dropped genre entry) fold it into the line as `key=value` text with no JSON and no double quotes, for example `[contact] send failed: reason=http status=401`: FR-12's mask turns quoted text into `[text]`, and a second argument would not reach the event at all. The database helpers append the failure kind they compute, for example `failed: PostgrestError (unavailable)`, so an outage and a bug at the same site read differently.
- **Delivery.** `reportServerError` defers its `flush` with `after()`. The Next docs say `after()` in a static page runs at build time or on revalidation, so build prerender is covered; they say nothing about a `"use cache"` scope, where several reads log (poems, collections, Contentful). When `after()` throws there, the reporter leaves the event to the SDK's own send, which `captureException` has already started: best effort, since on Vercel an instance may stop right after the response and lose it. No new dependency for the platform's `waitUntil`. Task 9.1 probes it first and records whether events arrive and whether the page and the build still succeed with the throw caught; a failed page or build, or no event from a cache scope at all, stops the group for the owner before any code. A failure inside a cache scope is reported only when the read runs, including a background refresh of a stale failure, and the failure value is cached for seconds.
- **Who decides.** Which Supabase failure kinds are sent is one exhaustive `Record<SupabaseFailure, boolean>` beside `classifySupabaseError` in `shared/lib/supabase/`, read through one function that also takes the client the read used: `unknown` and `unavailable` are sent for every client; `unauthenticated` is sent only for the cookie-less public client, where it means the app's own key was refused, since that client carries no reader session; `restricted` is never sent. A new failure kind then fails to compile until someone decides it. The log helpers stay in each feature (`docs/architecture.md`, no cross-feature imports): each calls that function, adds its own kinds (a schema failure is sent; admin's `forbidden` is not), and calls `reportServerFailure` or keeps its plain line. `admin/dal/rpc-failure.ts` classifies before it decides, so a non-admin's `42501` writes its plain line and its security line as before and sends nothing. `authors/dal/profile-failure.ts` serves public reads and cookie-client writes alike, so its callers pass the client. `console.warn` lines (the app's own limits, a banned sign-up, security events) never send, with one exception: Supabase's own 429 behind an auth form's `rate-limited` security line is also sent through `reportServerFailure`, since every call reaches Supabase from the app server and that limit stops the whole site, not one reader (FR-19). That includes the recovery request's email send limit, which the form answers as sent: the same code may be the project's hourly email limit, under which no reader gets a letter (owner, 2026-12-01). The proxy's `shared/lib/supabase/session.ts` keeps its plain `console.error`. The DAL keeps skipping `SupabaseConfigError`; of the sites that log it, only the Google sign-in start and callback send it, as one of their failures.
- **Session check once per request.** `getSessionState` (`auth/dal/current-user.ts`) is wrapped in React `cache()`: the header, the admin controls, the author link and the page gate share one check per request, so an Auth outage sends one event per render, and Supabase gets one call instead of several. React's `cache()` remembers results only inside a server request, so a unit test checks the wrapping and the production build checks one event per render (task 9.5).
- **Browser reporter (group 10).** `reportRejectedCall(operation, error, detail?)` in `shared/lib/error-reporting/report-rejected-call.ts`, client-safe and imported by that subpath: the mirror of `shared/lib/supabase`, whose index is client-safe and whose server-only modules are subpaths. It writes one line with `console.error`, built from `operation` (area and operation), the error's type and the optional `detail`, so no call site works out the type itself (owner, 2026-12-01, from the group 10 review), then calls `captureException(error)` only when `isBrowserOnline()` (`shared/lib/network`) is true; the browser `beforeSend` scrubs and masks it like every other event. The error itself is sent, not the line: its name and message (an action a new deploy replaced, a body over the size limit, an unreadable server answer) are what the line cannot say. Every client function that catches a rejected Server Action call replaces its line with this one call; the nine that log nothing today get one too. Where a catch handles only a `TypeError` and rethrows the rest, only that branch reports: the rethrown error reaches the error screen and FR-12. A dropped connection is the common rejection and, offline, is not sent.

```mermaid
sequenceDiagram
    participant B as Browser
    participant N as App server
    participant S as Supabase or another service
    participant E as Error tracker
    B->>N: page request or action call
    N->>S: read or write
    alt expected refusal (signed out, restricted, the app's own limit, captcha rejected)
        N->>N: log or security line only
        N-->>B: existing message
    else unexpected failure, not in the proxy
        N->>N: log line
        opt DSN set
            N->>E: HandledFailure event, message = log line
            alt tracker unreachable, or after() unavailable and the instance stops
                E--xN: event dropped
            end
        end
        N-->>B: existing message, unaffected either way
    end
    alt action call rejects in the browser
        B->>B: log line
        opt online and DSN set
            B->>E: error name and masked message
            alt tracker unreachable
                E--xB: event dropped
            end
        end
        B->>B: existing failure state
    end
```

Alternatives: one wrapper over every DAL read (a second error policy beside the features' own, rejected); sending the caught value itself (plain objects and unmasked row quotes, rejected); sending only bugs and broken settings, not outages (the owner chose to hear about outages too); reporting the proxy's session check (it runs on every request, prefetches included, and repeats the page's own check, rejected).

## Risks / Trade-offs

- [Captcha needs JavaScript] → no change for readers: every sign-in path, Google included, already needs it (proposal, Decisions).
- [Cloudflare outage blocks sign-in, sign-up and contact] → fail closed; the owner can turn Auth captcha off in the dashboard.
- [Turnstile test keys need network access in local scenarios] → accepted; unit tests mock the widget and verifier.
- [A single-use token reused after a failed submit] → reset after every submission, covered by tests.
- [Admin locked out by a lost device] → dashboard path in `docs/environment.md`.
- [Recorded admin scenarios fail at `aal1`] → seeded local factor and a helper that enters the code.
- [A signed-in, non-recovery user redirected to `/login`] → the task checks what that page shows a signed-in reader.
- [A trigger on a Supabase-managed table] → a supported customisation (the function lives in `public`), verified on the local stack; the hosted project confirms it at the first `supabase db push`. The Firewall does not cover Storage, so the trigger is the only bound.
- [Two failed cleanups fill an author's spare places and stop their uploads] → accepted (owner, 2026-11-28): removal failures are logged, and the owner deletes the leftover files in the dashboard.
- [Direct Storage API uploads skip re-encoding: an author can store unprocessed bytes and point their own photo or illustration at them] → only their own file is exposed; FR-10 covers the app's path; signed upload URLs are out of scope.
- [Re-encoding costs CPU and memory in the action] → one image per call, input capped at 5 MiB, by pixels and by decoded bytes. Several calls at once still add up.
- [Seed guard passes on an empty hosted database, which would get an admin with a public password and TOTP secret] → the rule "never seed a hosted project" stays, and the check script (D10) fails on any `example.test` account.
- [The widget sends visitors' data to Cloudflare] → it mounts only on the auth pages and the open contact dialog; the privacy policy update names Cloudflare.
- [A long outage spends the tracker's monthly event quota: one event per failing read run and per page render's session check] → accepted (owner, 2026-11-30): repeats fold into one issue, cached failures send once per cache lifetime, the proxy sends nothing, and Sentry's spike protection (checked in the Deploy checklist) caps a flood.
- [A read that fails slowly is stale before it is cached: with Supabase answering 503 the client retries for about 7 s, so each request reads again and sends again (seen in 9.5)] → the same quota bound as above (spike protection); the caching is unchanged by this change.
- [`after()` may not be allowed inside a cache scope] → the event is left to the SDK's own send, best effort: on Vercel it may be lost when the instance stops right after the response; task 9.1 probes it, and the page and build outcome with the throw caught, before the code.
- [A missing Supabase configuration is sent only when someone starts or finishes a Google sign-in: the proxy and the DAL send nothing for it] → accepted (owner, 2026-11-30): every Supabase-backed page then shows unavailable, which the post-deploy check sees at once.
- [Masking hides ids the log keeps, such as the case id of a failed admin warning] → accepted: the log line still carries it, and the event's time and area find that line.
- [A future `console.error` or browser catch for an unexpected failure that bypasses the reporters] → `docs/code-style.md` gains the rule for both reporters, and review checks it.

## Migration Plan

Nothing is deployed, so there is no compatibility window. At the first deploy, in order: `supabase db push` (all migrations); hosted Auth settings (hook, URLs, captcha, TOTP, password settings); app variables; deploy; insert the owner into `public.admins`; the owner enrols; Firewall rules; raise Auth rate limits only after the captcha works; run the check script. Rollback of a migration: revert the app, then the down migration in its header. Turning a hosted setting off is the rollback for captcha.

## Scaffold map

| File | Responsibility | Exports |
| --- | --- | --- |
| `src/shared/lib/supabase/cookie-options.ts` | auth cookie options (D1) | `getSessionCookieOptions` |
| `src/features/auth/model/recovery-session.ts` | recent recovery session predicate (D3) | `isRecentRecoverySession` |
| `src/features/auth/dal/recovery-check.ts` | the session's recovery answer (D3) | `checkRecoverySession`, `RecoveryCheckResult` |
| `src/shared/lib/turnstile/{index,config,client,turnstile.types}.ts` | server-side captcha verification (D5) | `verifyTurnstileToken`, `readTurnstileConfig`, result types |
| `src/shared/ui/TurnstileField/` | the captcha widget (D5) | `TurnstileField`, `TurnstileFieldProps`, `TurnstileFieldHandle` |
| `src/features/admin/model/totp.types.ts` | second factor result types (D6) | `TotpFactorResult`, `TotpEnrolmentResult`, `TotpVerifyResult`, `TotpVerifyAllowance` |
| `src/features/admin/dal/totp.ts` | factor read, enrolment, code check (D6) | `readTotpFactor`, `startTotpEnrolment`, `verifyTotpCode` |
| `src/features/admin/dal/totp-verify-allowance.ts` | the `totp_verify` limit (D6) | `consumeTotpVerifyAllowance` |
| `src/features/admin/pages/AdminVerifyPage/` | `/admin/verify` page and its gate (D6) | `AdminVerifyPage`, `AdminVerifyPageContent` |
| `src/features/admin/components/TotpEnrolment/` | enrolment screen (D6) | `TotpEnrolment` |
| `src/features/admin/components/TotpCodeForm/` | code form (D6) | `TotpCodeForm`, `TotpCodeFormProps` |
| `src/shared/lib/image-file/reencode-image.ts` | server re-encode (D7) | `reencodeImage` |
| `src/shared/lib/security-log/` | security event lines (D9) | `logSecurityEvent`, `SecurityEvent`, `SecurityEventSource` |
| `src/shared/lib/error-reporting/` | server error reporter (D9) | `reportServerError` |

Also added: `AmrEntry` in `shared/lib/supabase/claims.ts` and `ReencodeResult` in `shared/lib/image-file/image-file.types.ts`. Written with their tasks, not stubbed: the `/admin/verify` route and breadcrumb files and the Server Actions, the instrumentation files, `global-error.tsx`, the scrubbing function, the hosted check script and the migrations.
