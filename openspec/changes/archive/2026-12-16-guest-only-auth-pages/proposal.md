## Why

The sign-in and sign-up pages are for guests. A reader who is already signed in has nothing to do there, yet today `/login` and `/signup` render their forms for them (a bookmark, the browser's Back button, an old tab). They should go to the home page instead.

## What Changes

- **FR-1**: the proxy redirects a signed-in page request for `/login` or `/signup` to the home page `/` (HTTP 307), before the page renders. It reuses the session state the proxy already reads for the `/account` gate, so there is no extra Supabase call.
- Only page requests (GET/HEAD without a `Next-Action` header) with a confirmed signed-in session are redirected. A guest, a request whose session state is unknown, and Server Action calls pass through unchanged.
- No query parameter exempts a signed-in reader, `/login?error=recovery-failed` included: until sign-out these pages are closed to them.
- `/reset-password` is not redirected: a recovery link signs the reader in and then opens it, so the page must stay reachable while signed in.
- `/auth/confirm` and `/auth/callback` are route handlers that finish a link or a Google sign-in, not pages a reader browses to; they are not redirected.
- **NFR-1**: the decision reuses the session state the proxy already reads; no extra Supabase call.
- The `/login` and `/signup` pages keep their own markup; no screen changes.


## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: adds the guest-only rule for the sign-in and sign-up pages (new requirement; the existing sign-in and sign-up page requirements are unchanged).

## Impact

- `src/proxy.ts`: one more redirect branch next to the signed-out `/account` branch; the redirect helper takes its target.
- `src/shared/config/account-paths.ts`: a named list of guest-only paths and a matcher, next to `isAccountPath`.
- `src/tests/proxy.test.ts`: new cases.
- No data schema, no API contract, no dependency, no UI screen.
- Known side effect: a signed-in reader sent to `/login?error=...` lands on the home page and does not see the message. That includes a stale recovery session (`/reset-password` after 15 minutes, or a dead recovery link opened while signed in): to get a new letter the reader signs out first. Accepted by the owner on 2026-12-16. The notice after a failed global sign-out (password-recovery FR-6) links to `/login`; if the session stayed, the reader lands on `/`, which is accepted.
- `docs/architecture.md` gets one sentence about the guest-only redirect.
