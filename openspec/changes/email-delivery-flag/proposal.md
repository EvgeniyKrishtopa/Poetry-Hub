# Proposal

## Why

The first deploy runs on free tiers with no own domain (owner, 2026-12-18). Without custom SMTP, hosted Supabase
Auth sends letters only to the organisation's team members, at most 2 an hour, and custom SMTP needs a verified
domain. So the sign-up confirmation and the password recovery letters cannot reach readers. The site launches with
Google sign-in only. For the same reason the admin's moderation letters (Resend) cannot be sent, so a warning
would never start its 24-hour period.

## What Changes

- One server-only flag says the site can send email. It is off unless set, so production has it off.
- Flag off: `/login` and `/signup` offer Google only; the sign-in, sign-up, recovery-request and new-password
  actions and the email confirmation link refuse without calling Supabase; `/reset-password` leads to `/login`.
- Flag off: the admin gets no warning action and no standard letter is attempted; block, ban and delete still work;
  an unwarned block no longer asks to confirm.
- Flag on: today's behaviour, for local development, the seeded password accounts and the tests.
- The hosted Supabase project has the Email provider off, which refuses direct password sign-up and sign-in calls
  to Supabase Auth. Direct recovery calls rest on the captcha and on there being no SMTP sender.
  `npm run check:hosted` expects it, with Google on and new sign-ups allowed.
- Deploy documents describe a Google-only launch.

Out of scope: buying a domain, custom SMTP or Resend setup, removing the email authentication code, any change to
the Google sign-in flow or to TOTP.

## Requirements

Full text and Given/When/Then criteria are in `specs/`.

| ID | Capability | Requirement |
| --- | --- | --- |
| FR-1 | `email-delivery-availability` | Email delivery is off unless the flag is exactly `true` |
| FR-2 | `email-delivery-availability` | The sign-in page offers Google only when off |
| FR-3 | `email-delivery-availability` | The sign-up page offers Google only when off |
| FR-4 | `email-delivery-availability` | The four password actions refuse when off |
| FR-5 | `email-delivery-availability` | `/reset-password` redirects to `/login` when off |
| FR-6 | `email-delivery-availability` | The email confirmation link opens no session when off |
| FR-7 | `email-delivery-availability` | Behaviour with the flag on is unchanged |
| FR-8 | `deploy-readiness` | The hosted check expects a Google-only project |
| FR-9 | `email-delivery-availability` | No warning can be sent when off |
| FR-10 | `email-delivery-availability` | No standard action email is attempted when off |
| FR-11 | `email-delivery-availability` | A block asks no "not warned" confirmation when off |
| NFR-1 | `email-delivery-availability` | The flag stays on the server; pages stay prerendered |
| NFR-2 | `email-delivery-availability` | The deploy documents match a Google-only launch |

## Mockups

Claude Design, approved by the owner 2026-12-19: [canvas](https://claude.ai/artifact/J4TzxKMWTqSz5Km636MRTL). With delivery off:

| Screen | Boards |
| --- | --- |
| `/login` | `Login-*`, `LoginStates-*` (states a–h) |
| `/signup` | `Register-*`, `RegisterStates-*` (states a–g) |
| `/admin/violations` | `Violations-*`, `ViolationsBan-*`, `ViolationsBlocked-*` |

Each exists at 1280, 640 and 320 px, light and dark. With delivery off the Google button is the page's primary
button, as wide as its content, centred with the heading.

## Capabilities

### New Capabilities

- `email-delivery-availability`: whether the site can send email, and what readers and the admin get when it cannot.
  Where it is off, it takes precedence over `auth`, `password-recovery`, `moderation-notifications` and
  `violation-review`.

### Modified Capabilities

- `deploy-readiness`: the hosted check also expects the provider settings of a Google-only launch.

## Impact

- `src/shared/lib/email/`: the flag reader.
- `src/features/admin/`: the case row, the warning action and the standard-notice step.
- `src/features/auth/`: the sign-in, sign-up, Google and new-password components, four actions,
  the two confirmation reads.
- `scripts/hosted-config/`, `vitest.config.mts`, `playwright.config.ts`.
- One new variable, `EMAIL_DELIVERY_ENABLED`. The owner adds it to `.env.local` and `.env.example`.
- Docs: environment, pre-deploy checklist, business features, architecture, security post-deploy, README if it
  names email sign-up. The privacy policy text is in Contentful (owner).
- The About page's rules in Contentful promise letters; the owner rewrites them.
- Sign-in and violation-list screens change, so a Claude Design brief precedes the UI group.
- No migration, no dependency. No production account has a password.

## Decisions

Owner, 2026-12-19; no questions are open.

- The flag is an environment variable, not a Contentful entry or a code constant.
- One flag covers sign-in by email and moderation letters.
- With it off, a block asks no "not warned" confirmation, and the forms' links between `/login` and `/signup` go.
- A direct call that Supabase accepts after the deploy stops the launch.
