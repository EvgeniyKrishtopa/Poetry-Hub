# Design

## Context

`/login` and `/signup` are partially prerendered (Cache Components); `?error=` is read inside Suspense. All email
authentication goes through four actions in `features/auth/actions/auth.actions.ts` and two reads in
`features/auth/dal/` (`confirm-sign-up.ts`, `confirm-recovery.ts`). The publishable key is public, so anyone can
call Supabase Auth directly, past the app.

Moderation letters go through `features/admin/actions/send-warning.actions.ts` and `send-action-notice.ts`. The
notice result already has a `skipped` outcome that adds nothing to the admin's success line.

## Goals / Non-Goals

**Goals:** one switch, fail-closed; refusal in two layers (the app and the hosted project); no new types or
dependencies; on the client, only boolean props.

**Non-Goals:** a general feature-flag system, switching without a redeploy, changing Google sign-in.

## Decisions

**D1. One server-only function in `shared/lib/email/`** reads `EMAIL_DELIVERY_ENABLED === "true"`: auth and admin
both need it. Alternatives: a `NEXT_PUBLIC_` variable (the browser does not need it); a feature's `model/` (kept for
pure, client-safe code); a Contentful entry (an editor would switch a security setting, and sign-in would depend on
Contentful); a code constant (one value for every environment, but local development needs it on).

**D2. Pages read it at prerender, without `connection()`.** The value is baked into the static shell, so the pages
keep their rendering mode. Actions, route handlers and the per-request admin pages read it at request time. Set it
for build and runtime; a change needs a redeploy.

**D3. Server components branch, client forms stay untouched.** `SignInPanel` renders only the session-expired
notice when off; a new `SignUpPanel` does the same job for `/signup` (renders `SignUpForm` or nothing);
`GoogleSignInPanel` drops the separator and the hint (ADR 0021 point 3 applies only while a password path exists).
The links between the two pages go with the forms. Route files stay composition only.
One exception to untouched client components: per the mockups, `GoogleSignInButton` is `primary`
when off (a prop from `GoogleSignInPanel`) and `outline` when on; it is as wide as its content and centred in both.
When off, `/login` and `/signup` also centre the heading and the notices (owner, 2026-12-19, replacing the
mockups' full-width button).

**D4. Refusals reuse the existing failure values.** Each action checks first and returns its `unavailable` failure.
The two confirmation reads return their failed outcome, so `/auth/confirm` needs no change. No security log line:
there is nothing to investigate.

**D5. `ResetPasswordPage` redirects to `/login` when off**, before its Suspense boundary. Alternative: `notFound()`,
which also needs the breadcrumb slot to hide its trail.

**D6. Hosted Email provider off.** It stops direct password calls to Auth; the hosted captcha (ADR 0024) stays on
and is the second barrier. It disables email password
sign-in as well as sign-up (context7, Supabase `GOTRUE_EXTERNAL_EMAIL_ENABLED`); the global "Allow new users to
sign up" stays on, or Google sign-up stops. The check compares `external_email_enabled`, `external_google_enabled`
and `disable_signup`; confirm the three field names in the Management API reference before coding.

**D7. Admin side.** The violations page passes the flag to the case rows as a prop: no warning button and no
not-warned note. `sendWarning` returns the existing `config` failure first. `sendActionNotice` returns `skipped`
first, so nothing is sent or logged. The ground choice drops its warning sentence: `UserModerationPageContent` and
`AddToViolationsControlContent` pass the flag down to `GroundChoiceDialog`. No migration.

**D8. Tests run with the flag on** through `test.env` in `vitest.config.mts` and `webServer.env` in
`playwright.config.ts`; off-state tests stub it per test. The local stack's `supabase/config.toml` is unchanged. An ADR records the launch with no email.

```mermaid
sequenceDiagram
    participant C as Caller
    participant A as App
    participant S as Supabase Auth
    C->>A: password action, or GET /auth/confirm, or GET /reset-password
    alt flag off
        A-->>C: unavailable, or 303 /login?error=… (shows no alert), or redirect to /login
    else flag on
        A->>S: as today
        S-->>A: answer
        A-->>C: result
    end
    C->>S: direct call with the publishable key
    alt password sign-up or sign-in
        S-->>C: refused (Email provider off)
    else recovery
        S-->>C: refused without a captcha token; with one, letters reach team members only
    end
```

## Risks / Trade-offs

- [The app's flag is off but the hosted provider stays on] → `check:hosted` fails before the deploy.
- [The provider setting may not cover every email endpoint, recovery in particular; not verified] → accepted residual
  risk: captcha stays on for the auth endpoints, and without SMTP no letter reaches a non-member.
- [A manual direct call without a captcha token is refused by the captcha even with the provider on] → it checks the
  captcha only (each call must be refused, else the launch stops); `check:hosted` is the proof the provider is off. Without SMTP no letter reaches
  a non-member anyway.
- [`.env.local` lacks the variable, local sign-in disappears] → the first task asks the owner to add it.
- [A running dev server keeps its environment] → restart it before the browser scenarios.

## Migration Plan

Before the deploy: leave the variable unset on Vercel; turn the hosted Email provider off; no `RESEND_API_KEY` is needed; run `check:hosted`.
To turn email on later: a domain, custom SMTP and templates, Resend, provider on, variable `true`, redeploy, and
update the check's expectations. Rollback of this change: revert; no data to migrate.
