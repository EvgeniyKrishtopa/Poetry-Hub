# Tasks

## 1. Flag and server refusal <!-- judgement-heavy -->

- [x] 1.1 Owner adds `EMAIL_DELIVERY_ENABLED=true` to `.env.local` and the bare name to `.env.example` (agents are
  denied both files). FR-1, FR-7; verify the owner confirms.
- [x] 1.2 Add the flag reader in `src/shared/lib/email/`, set the flag on in `vitest.config.mts` and
  `playwright.config.ts`. FR-1, FR-7, NFR-1; verify its tests for unset, `true` and other values, and the existing
  suite, pass.
- [x] 1.3 Refuse first in each of the four action bodies, after schema validation. FR-4; verify tests show `unavailable` and no Supabase
  client, recovery check or allowance call.
- [x] 1.4 Refuse in `confirmSignUp` and `confirmRecovery`. FR-6; verify tests show the failed outcome without
  `verifyOtp`.

- [x] 1.5 Refuse in the warning action and skip the standard notice. FR-9, FR-10; verify tests show no send, no
  mark and no log row when off.

## 2. Screens (waits for the approved Claude Design link) <!-- judgement-heavy -->

- [x] 2.1 Sign-in and Google panels show Google only when off. FR-2; verify component tests for both states,
  including the error values and the session-expired notice. Per the mockups the Google button is `primary` and
  full width when off; check in a browser that both labels stay on one line at 320 px.
- [x] 2.2 Add `SignUpPanel` and use it in `/signup`. FR-3; verify component tests for both states.
- [x] 2.3 Redirect from the new-password page when off. FR-5; verify its test for both states.

- [x] 2.4 Hide the warning button and the not-warned note on the violations page. FR-9, FR-11; verify component
  tests for both states.

## 3. Hosted check <!-- judgement-heavy -->

- [x] 3.1 Expect the Email provider off, Google on and sign-ups allowed in `scripts/hosted-config/compare.mjs`,
  after confirming the field names in the Management API reference. FR-8; verify `scripts/tests` cover each
  mismatch and a missing field.

## 4. Documents <!-- judgement-heavy -->

- [x] 4.1 Update `docs/environment.md`, `docs/pre-deploy-checklist.md`, `docs/deploy-checklist-review.md`,
  `docs/business-features.md`, `docs/architecture.md`, `docs/security-post-deploy.md` and `README.md`; keep email
  features in feature descriptions, marked off in production; mark `docs/deferred.md` admin-violations-feedback 6.4
  as not a launch item. Add the direct-call checklist step (each call refused; `check:hosted` proves the
  provider). NFR-2; verify a search for SMTP, recovery and "Confirm sign up" finds no launch requirement and the
  direct-call step is present.
- [x] 4.2 Write paste-ready Russian privacy policy and About rules text in `docs/launch-texts.md` (English around
  it) and link it from the checklist. NFR-2; verify the link and that the text promises no letters.
- [x] 4.3 Write the ADR for a launch with no email. NFR-2; verify it names the flag and the hosted setting.
- [x] 4.4 Record the deploy-time checks of NFR-2 (direct calls, owner follows the checklist) in `docs/deferred.md`.
  NFR-2; verify both entries exist. <!-- deferred: docs/deferred.md -->

## 5. Integration checks <!-- judgement-heavy -->

- [x] 5.1 With `EMAIL_DELIVERY_ENABLED=false` set on both commands (it overrides `.env.local`), `npm run build`,
  `npm run start` and check `/login`, `/signup`, `/reset-password` and `/auth/confirm`
  on the production server. The violations page is covered by the 2.4 tests only. FR-2, FR-3, FR-5, FR-6, NFR-1; verify pages match the specs, `/login` and `/signup` keep their rendering
  mode, and record the mode of `/reset-password`.
  Result: route modes are identical to `main`; `/reset-password` is Partial Prerender and answers 307 to `/login`.
- [x] 5.2 With the flag on, replay the recorded browser scenarios. FR-7; verify they pass.
  Result: 88 of 88 passed.
