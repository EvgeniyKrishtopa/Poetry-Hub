## Why

The sign-in and sign-up pages are for guests. A reader who is already signed in has nothing to do there, yet today `/login` and `/signup` render their forms for them (a bookmark, the browser's Back button, an old tab). They should go to the home page instead.

## What Changes

- **FR-1**: the proxy redirects a signed-in page request for `/login` or `/signup` to the home page `/` (HTTP 307), before the page renders. It reuses the session state the proxy already reads for the `/account` gate, so there is no extra Supabase call.
- Only page requests (GET/HEAD without a `Next-Action` header) with a confirmed signed-in session are redirected. A guest, a request whose session state is unknown, and Server Action calls pass through unchanged.
- `/login?error=recovery-failed` is not redirected: a signed-in reader whose recovery session went stale is sent there to be offered a new recovery letter. For the same reason the new-password form's "link expired" state links to that address instead of plain `/login` (password-recovery FR-8).
- `/reset-password` is not redirected: a recovery link signs the reader in and then opens it, so the page must stay reachable while signed in.
- `/auth/confirm` and `/auth/callback` are route handlers that finish a link or a Google sign-in, not pages a reader browses to; they are not redirected.
- **NFR-1**: the decision reuses the session state the proxy already reads; no extra Supabase call.
- The `/login` and `/signup` pages keep their own markup; no screen changes.


## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `auth`: adds the guest-only rule for the sign-in and sign-up pages (new requirement; the existing sign-in and sign-up page requirements are unchanged).
- `password-recovery`: FR-8's "link expired" state links to `/login?error=recovery-failed` instead of `/login`.

## Impact

- `src/proxy.ts`: one more redirect branch next to the signed-out `/account` branch; the redirect helper takes its target.
- `src/shared/config/account-paths.ts`: a named list of guest-only paths and a matcher, next to `isAccountPath`.
- `src/tests/proxy.test.ts`: new cases; `src/features/auth/components/ResetPasswordForm/ResetPasswordForm.tsx` and its test (the link); a test in `src/features/auth/tests/` for the shared constant.
- No data schema, no API contract, no dependency, no UI screen.
- Known side effect: a signed-in reader who follows a failed sign-up link or a failed Google sign-in to `/login?error=...` lands on the home page and does not see that message (the recovery-failed message is exempt). The notice after a failed global sign-out (password-recovery FR-6) links to plain `/login`; if that sign-out left the session in place, the reader lands on `/`, which is accepted.
- `src/features/auth/model/auth.constants.ts` re-exports the `recovery-failed` value from `shared/config`; `docs/architecture.md` gets one sentence about the guest-only redirect.
