| Requirement | Tests | Level |
| --- | --- | --- |
| FR-1: signed-in reader opens the sign-in page | Proxy test: signed-in GET `/login` gives a 307 to `/` on the request's origin, no query string, all four security headers, `Cache-Control: private, no-store` | unit |
| FR-1: signed-in reader opens the sign-up page | Proxy test: signed-in GET `/signup` gives a 307 to `/` | unit |
| FR-1: query string and trailing slash | Proxy tests: signed-in `/login?error=confirm-failed` and `/signup/` redirect to `/` with no query; `/login-help` and `/signups` pass through | unit |
| FR-1: HEAD request | Proxy test: signed-in HEAD `/login` gives the same 307 | unit |
| FR-1: guest opens the pages | Proxy test: signed-out GET `/login` and `/signup` pass through | unit |
| FR-1: session state unknown | Proxy test: unknown-state GET `/login` passes through | unit |
| FR-1: form submit is never redirected | Proxy test: signed-in POST `/login` with a `Next-Action` header passes through; the existing `/account` Server-Action case stays green after `isPageRequest` is extracted | unit |
| FR-1: expired recovery session exemption | Proxy tests: signed-in `/login?error=recovery-failed`, `/login/?error=recovery-failed` and `/login?error=recovery-failed&x=1` pass through; `/login?error=confirm-failed` and `/login?error=recovery-failed-x` redirect. A test in `features/auth/tests` ties `RECOVERY_FAILED_TARGET` to the shared constant | unit |
| FR-1: recovery and link routes stay reachable | Proxy test: signed-in GET `/reset-password`, `/auth/confirm`, `/auth/callback` pass through | unit |
| FR-1: refreshed session cookies ride on the redirect | Proxy test: the refresh sets a cookie, the `/login` redirect carries that `Set-Cookie` | unit |
| NFR-1: one session read | Proxy test: `getClaims` called once on a redirected `/login` | unit |
| password-recovery FR-8: session ended while the form was open | Component test of `ResetPasswordForm`: the «Перейти ко входу» link's `href` is `/login?error=recovery-failed`, no form shown | unit |
| password-recovery FR-8: any other failure, password not kept | Existing `ResetPasswordForm` tests stay green unchanged | unit |
| (no regression) the `/account` redirect | Existing `/account` proxy tests stay green unchanged after the helper refactor | unit |

The in-browser checks (Back button, a stale recovery session end to end) are manual, in task 1.7; prefetch behaviour is checked in `next-config-hygiene` task 1.3.
