## Context

`src/proxy.ts` already refreshes the Supabase session on every request and learns the session state (`signed-in`, `signed-out`, `unknown`) from the same `getClaims()` call. It uses that state to send a signed-out page request under `/account` to `/login` (reader-account FR-19). `HOME_PATH`, `SIGN_IN_PATH` and `SIGN_UP_PATH` already exist as named constants. The proxy's session read is already diagrammed with its failure branches in `openspec/changes/archive/2026-10-17-add-author-profiles/design.md`.

## Goals / Non-Goals

**Goals**
- A signed-in page request for `/login` or `/signup` ends on `/`, before any page code runs.
- No new Supabase call and no new module.

**Non-Goals**
- Redirecting `/reset-password`, `/auth/confirm` or `/auth/callback`.
- A return-to parameter, or any message explaining the redirect.
- Changing what the sign-in or sign-up pages render for a guest.

## Decisions

**D1. Redirect in the proxy, not in the pages.** The proxy already holds the session state, and the `/account` gate sets the precedent. A redirect from inside a page streams, so the reader would briefly see the form before a client-side redirect (docs/decisions/0006). Alternative rejected: a check in each page's server component. Its session read would be shared with the header's through React `cache`, so the cost is not the reason; the flash of the form is.

**D2. Same rules as the `/account` gate.** Page requests only (GET/HEAD, no `Next-Action` header), and only on `signed-in`. `unknown` fails open: the guest pages render, as the `/account` gate does for its own `unknown` case in the other direction. A Server Action POST to `/login` (the sign-in submit itself) must never be redirected, or sign-in would break mid-submit.

**D3. One page-request rule, one redirect helper with a target.** The GET/HEAD-without-`Next-Action` test moves out of `isSignedOutAccountPageRequest` into one `isPageRequest(request)` that both checks call, so the guard that keeps sign-in submits working lives in one place. `redirectToSignIn` becomes a neutrally named `redirectTo(request, refreshed, path)`; both branches use it. It keeps the refresh's cookies, 307, and `Cache-Control: private, no-store`, because the answer depends on the session. The query string is dropped, as for the `/account` redirect.

**D4. Named path list in `shared/config/account-paths.ts`.** `GUEST_ONLY_PATHS = [SIGN_IN_PATH, SIGN_UP_PATH]` and `isGuestOnlyPath(pathname)`, matching the exact path and the same path with a trailing slash (as `isAccountPath` does for its prefix). No wildcard, so `/login-help` or `/signups` is not matched.

**D5. `/reset-password` stays reachable.** `/auth/confirm` verifies a recovery link, which signs the reader in, and then sends the browser to `/reset-password`. Redirecting it would make password recovery impossible.

**D6. No exemption by query (owner, 2026-12-16).** A signed-in reader is redirected from `/login` and `/signup` whatever the query says. An earlier draft let `/login?error=recovery-failed` through so that a reader with a stale recovery session could ask for a new letter; the owner rejected it: until sign-out these pages are closed. Such a reader lands on `/`, signs out, and asks for the letter as a guest.

```mermaid
sequenceDiagram
    participant B as Browser
    participant P as Proxy
    participant R as /reset-password
    B->>P: GET /reset-password (signed in, session older than 15 min)
    P->>R: pass through (not a guest page)
    R-->>B: streamed redirect to /login?error=recovery-failed (200 plus client navigation)
    B->>P: GET /login?error=recovery-failed (signed in)
    P-->>B: 307 /
```

## Risks / Trade-offs

- [A signed-in reader sent to `/login?error=...` loses the message and, for a stale recovery session, the offer of a new letter] → accepted by the owner: signing out restores both (D6).
- [The browser's Back button may show `/login` from the client router cache without a request, so the proxy never sees it] → not covered by the proxy; checked by hand in task 1.7, and accepted if it shows the form (the form then submits as usual).
- [A reader signs in and the form's own navigation targets `/login` again] → the sign-in action navigates away on success; the redirect only fires on a later page request. Verified by the existing sign-in tests plus the new proxy tests.
- [A cached redirect reaching a guest] → the redirect carries `Cache-Control: private, no-store`.

- [Prefetching: `ButtonLink` is a `next/link`, so a signed-in reader's prefetch of `/login` gets the 307, and what the client router does with a redirected prefetch cannot be settled by reading] → the production-build check of `next-config-hygiene` task 1.3 covers it; this change's own manual check (task 1.7) runs on `npm run dev`, where nothing is prefetched.

## Open Questions

None.

