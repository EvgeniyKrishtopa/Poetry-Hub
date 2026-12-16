## 1. Guest-only redirect in the proxy <!-- judgement-heavy -->

- [x] 1.1 In `src/shared/config/account-paths.ts`, add `GUEST_ONLY_PATHS` (sign-in and sign-up), `isGuestOnlyPath(pathname)` (exact match, optional trailing slash) (FR-1, D4)
- [x] 1.2 In `src/proxy.ts`, extract `isPageRequest(request)` from the `/account` check, add the signed-in guest-page check, and turn `redirectToSignIn` into `redirectTo(request, refreshed, path)`; redirect to `HOME_PATH` (FR-1, NFR-1)
- [x] 1.3 Add tests to `src/tests/proxy.test.ts` for every scenario of the guest-only requirement, each marked `implements FR-1 of guest-only-auth-pages` (the one-session-read case `implements NFR-1 of guest-only-auth-pages`) (FR-1, NFR-1)
- [x] 1.4 Put the guest-only paths behind no query exemption: a signed-in `/login?error=recovery-failed` redirects too (FR-1, D6)
- [x] 1.5 Add one sentence about the guest-only redirect to the proxy paragraph of `docs/architecture.md` (FR-1)
- [x] 1.6 Run `npm run typecheck && npm run lint && npm run test:coverage && npm run build && npm run knip` (FR-1, NFR-1)
- [x] 1.7 Check by hand on `npm run dev`: a signed-in reader is sent from `/login` and `/signup` to `/`; a guest still signs in and up; sign in, then press Back; a recovery link still opens `/reset-password`; a signed-in reader with a stale recovery session ends on `/` (FR-1)
