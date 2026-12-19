# 0036. The site launches without email, behind one flag

## Status

Accepted (owner, 2026-12-19). ADR 0016, 0019, 0021, 0022 and 0024 stay in force where email delivery is on.

## Context

The first deploy runs on free tiers with no own domain (owner, 2026-12-18). Without custom SMTP, hosted Supabase Auth
sends letters only to the members of the Supabase organisation, at most 2 an hour, and custom SMTP needs a verified
domain. So neither the sign-up confirmation nor the password recovery letter can reach a reader, and the admin's
letters through Resend cannot be sent, so a warning would never start its 24-hour period. The publishable key is
public, so anyone can call Supabase Auth past the app.

## Decision

1. One server-only variable, `EMAIL_DELIVERY_ENABLED`, says whether the site can send email. It is on only when the
   value is exactly `true`; production leaves it unset.
2. Off: Google is the only way in; the password actions, the email confirmation link and the new-password page
   refuse or redirect; the admin has no warning action and no letter is attempted.
3. The hosted Supabase project has the Email provider off (`external_email_enabled: false`), the Google provider on
   and new users allowed to sign up. `npm run check:hosted` fails on anything else.
4. The email code stays in the repository and works with the flag on, for local development, the seeded accounts,
   the tests and the day a domain exists.

## Consequences

**Positive**

- The launch needs no domain, SMTP sender, Resend account or letter template.
- A missing variable means off, so a new environment cannot offer a form whose letter never arrives.

**Negative**

- A reader needs a Google account.
- A blocked or banned author, and an author whose work was deleted, is told nothing by the site.
- A harmful-content case is blocked without a warning step.
- Two switches, the app's flag and the hosted provider, must agree. The hosted check covers the second only.
- Recovery calls made directly to Supabase rest on the captcha and on there being no SMTP sender; that the provider
  switch refuses them too is not verified.

## Alternatives Considered

- Buy a domain before the launch — rejected: a cost and a setup the first deploy does not need.
- The built-in sender — rejected: it reaches only the organisation's members.
- Remove the email code — rejected: it works and returns with a domain.
- A `NEXT_PUBLIC_` variable, a Contentful entry or a code constant — rejected: the browser does not need the value, an
  editor must not switch a security setting, and local development needs a different value than production.
