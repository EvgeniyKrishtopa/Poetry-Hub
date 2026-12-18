# Pre-deploy checklist (first production deploy)

The order of work for the first deploy, on Vercel (ADR 0017) with a hosted Supabase project. This file says
**what to do and in which order**; the exact values and the reasons are in `docs/environment.md`. Where the two
disagree, `docs/environment.md` wins: fix this file.

Written 2026-11-28, updated 2026-11-30 (error tracker, group 7), 2026-12-04 (owner decisions; the security
change is merged; the cookie section of the privacy policy) and 2026-12-15 (review against the project: the
Node.js version, the Hobby plan's rule limit, the owner's checks by hand, the illustration size migration) and
2026-12-18 (web analytics in `main`; the owner's checks by hand that were kept only in the progress notes). Items
marked **[hardening]** belong to the change `pre-deploy-security-hardening`, in `main` since 2026-12-02; their
details are in `docs/environment.md`.

| When | Sections |
| --- | --- |
| Before the production build | 0 to 5 (captcha protection in 4 is switched on with the deploy itself), and "Owner decisions still open" |
| Deploy and the first hour, in order | 6 |
| After the deploy | 7, then "Recommended, not blocking" |

`NEXT_PUBLIC_…` variables, `SITE_URL` and the Contentful space id, token and environment are read **during the
build**: set them before it. Any variable change on Vercel takes effect only after a redeploy.

## Never do this

- `npx supabase config push` against a hosted project: it would switch the captcha off and set localhost
  addresses.
- Load the seed into a hosted database: no `db push --include-seed` with `--remote` (bare or with a value), `--linked` or a hosted `--db-url`, no `supabase bootstrap`, no
  `supabase db reset` with `--remote` (bare or `--remote=<ref>`) or the older `--linked`, or with a hosted
  `--db-url` (it wipes the database).
- Put Cloudflare's test keys on the hosting platform.
- Create a secret or service-role key for the app: it uses the publishable key only.
- Run Sentry's setup wizard (`@sentry/wizard`, `sentry init`): it adds its own config files with performance
  tracing on and no scrubbing (ADR 0029).

## 0. Finish the code

- [x] **[hardening]** Security event logs and the error tracker written (group 7).
- [x] **[hardening]** Merge group 7 (PR #302).
- [x] **[hardening]** ADR 0029 (what the error tracker may receive) accepted by the owner: the error message is
      sent, masked.
- [x] **[hardening]** Finish the change: error screens without a code (group 8), handled failures reaching the error
      tracker (groups 9 and 10), the hosted configuration check (group 11; its run is step 9 of section 6), static
      analysis (group 12).
- [x] **[hardening]** Merge the change into `main` (PR #314).
- [x] `web-vitals-and-search-visibility` is in `main` (PR #380, 2026-12-15). Its migration
      `20261212180000_poem_illustration_size.sql` is applied by the push in section 3.
- [x] `guest-only-auth-pages` (PRs #384, #385), `upgrade-cli-majors` (Supabase CLI 3, every hosted command names
      `--remote=<ref>`; PR #395) and `add-web-analytics` (PR #400, 2026-12-18) are in `main`. None adds a migration.
- [ ] The dev server's warning about a missing React `key` on the home page is fixed, or judged harmless.
- [ ] `main` is green in CI, and `npm run deps:audit` passes on the day of the deploy.

Checks by hand that the recent changes left to the owner (a real browser or phone, not the assistant's):

- [ ] The header logo in Firefox under the dark colour scheme, and the tab icon in a real tab, light and dark browser
      themes (`docs/deferred.md`, `vintage-design-upgrade` 6.1).
- [ ] The captcha and the theme button on a real phone (`ui-polish-and-theme-switcher`).
- [ ] The phone menu on a real iPhone (`responsive-header-and-layout-polish`).
- [ ] The hover states and the pen cursor (`url(/cursor-pen.svg)`) on a production build (`vintage-design-upgrade`).
- [ ] The header height: 73 px at 896 px and wider, while the spec of `vintage-design-upgrade` (FR-1) said it keeps
      its height and the old height was never measured. The owner accepts it or asks for a fix.
- [ ] A poem with a landscape illustration at 412 px width: the picture is whole and the text does not move while
      it loads (`web-vitals-and-search-visibility`; the local storage had no landscape file).

## 1. Accounts and services to create

- [ ] A hosted Supabase project.
- [ ] A Vercel project for this repository. Note its production address. A connected repository deploys `main`
      to production by itself, so a build can go out before steps 2 to 5 are done: connect it late, or keep the
      address private until step 6 and redeploy then. Check the Deployments tab right after the import.
- [ ] In that Vercel project, Settings → Build and Deployment → Node.js Version: 24.x, the version of `.nvmrc` and
      CI. A new project otherwise builds on Vercel's default (Node 26 as of 2026-12-15).
- [ ] The Vercel plan: Hobby allows one Firewall rate-limiting rule per project, and section 6 asks for two (see
      "Owner decisions still open").
- [ ] **[web-analytics]** In that project, Analytics → Enable, before the deploy of step 6.
- [ ] A Contentful space and a Content Delivery API token.
- [ ] A Google Cloud OAuth consent screen and a "Web application" client, redirect URI
      `https://<project-ref>.supabase.co/auth/v1/callback`.
- [ ] A Telegram bot and the chat id for the contact form.
- [ ] A Resend account with a **verified sender domain** and an API key (sending access).
- [ ] An SMTP sender for Supabase Auth's letters (the built-in one allows only a few per hour).
- [ ] **[hardening]** A Cloudflare Turnstile widget for the site's host.
- [x] **[hardening]** A Sentry project with the Next.js platform (created 2026-11-30).
- [x] **[hardening]** In that project's settings, Security & Privacy: "Prevent Storing of IP Addresses" on. The
      app cannot strip what Sentry adds on receipt (done by the owner, 2026-11-30).
- [x] **[hardening]** Delete the two test issues sent on 2026-11-30 (done by the owner).

## 2. Contentful content

- [ ] Content type `tag` (`name`, `slug`) and one published entry per genre.
- [ ] One published Home banner entry (`homeBanner`) and the Greeting entries `about_project_home` and
      `call_to_action_signup`.
- [ ] Published `greeting` entries (`key`, `title`, `message`) with the keys `about_page` and
      `privacy_policy`. Without them `/about` and `/privacy` show the error screen.
- [ ] The About page's text: add the wording from `docs/about-rules-proposal.md`.
- [ ] The privacy policy's text (the `privacy_policy` entry): cover the use of an account's address for moderation
      email. **[hardening]** Also name Sentry (receives error reports) and Cloudflare Turnstile (the bot check on
      the sign-in, sign-up, recovery and contact forms), and say that data is processed abroad.
- [ ] **[web-analytics]** The cookie section of the privacy policy (the `privacy_policy` entry): only necessary
      cookies are set (sign-in, protection of the forms), there is no cookie panel, and visits are counted by Vercel
      Web Analytics without cookies.

## 3. Database

Push every migration **before** the app ships. On an empty project one command applies them all in order.

- [ ] Link the CLI to the hosted project, then `npx supabase db push --remote=<ref>` (a bare `db push` acts on the local stack since CLI 3).
- [ ] Both buckets (`author-photos`, `poem-illustrations`) are public, 5 MiB, `image/png` and `image/jpeg`.
- [ ] **[hardening]** The push created these (SQL editor queries are in `docs/environment.md`):
  - [ ] trigger `only_admins_get_a_factor` on `auth.mfa_factors`;
  - [ ] trigger `cap_author_folder_objects` on `storage.objects`;
  - [ ] policy `image buckets take the plain upload only` on `storage.objects`.

## 4. Supabase dashboard

- [ ] URL Configuration: Site URL is the production address.
- [ ] Redirect URLs, exact, no `**` and no `localhost`: only `<site>/auth/callback?from=sign-in` and
      `<site>/auth/callback?from=sign-up`. The hosted config check fails on any extra entry.
- [ ] Email template "Confirm sign up": link `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`.
- [ ] Email template "Reset password": subject and body of `supabase/templates/recovery.html`, once the wording
      is confirmed.
- [ ] Providers → Email: "Confirm email" on; email OTP expiry 3600 s.
- [ ] Providers → Google: enabled, with the client id and secret.
- [ ] SMTP Settings: the custom sender. Rate Limits: raise the email limit.
- [ ] The pause between letters to one address (`max_frequency`, 60 s by default) is what you want.
- [ ] Hooks → Before User Created: Postgres function `public.reject_banned_signup`.
- [ ] **[hardening]** Password: minimum length 12; lowercase, uppercase, digits and symbols; "Secure password
      change" on; "Require current password" on if offered.
- [ ] **[hardening]** Multi-Factor: app authenticator (TOTP) enabled.
- [ ] **[hardening]** Attack Protection: captcha on, provider Turnstile, the secret key. Turn it on together
      with the deploy of the app that sends tokens.
- [ ] **[hardening]** Storage settings: S3 protocol connection off, no S3 access keys.
- [ ] JWT Keys: note the signing mode. **[hardening]** The plan expects asymmetric signing keys.

## 5. Environment variables on Vercel

Set them in the Production environment. "Build" ones must exist when the app is built, not only at runtime.

| Variable | Needed at | Note |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | build and runtime | |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | build and runtime | `sb_publishable_…`, never a secret key |
| `CONTENTFUL_SPACE_ID` | build and runtime | |
| `CONTENTFUL_ACCESS_TOKEN` | build and runtime | the cached public pages are prerendered with it |
| `CONTENTFUL_ENVIRONMENT` | build and runtime | optional, defaults to `master` |
| `CONTENTFUL_REVALIDATE_SECRET` | runtime | `openssl rand -hex 32` |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | runtime | |
| `RESEND_API_KEY`, `EMAIL_FROM` | runtime | |
| `SITE_URL` | build and runtime | only if the address differs from Vercel's production URL |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | build and runtime | **[hardening]** |
| `TURNSTILE_SECRET_KEY` | runtime | **[hardening]** |
| `NEXT_PUBLIC_SENTRY_DSN` | build and runtime | **[hardening]**, the Sentry project's DSN; unset means off |

No `SENTRY_AUTH_TOKEN`: source maps are not uploaded, so browser stack traces in Sentry show minified code.

- [ ] Every required variable above, and each optional one you need, is set in Vercel's Production environment
      before the build, with no quotes around the value.
- [ ] `.env.example` names each variable the app reads, without values.

## 6. Deploy and the first hour

- [ ] **[hardening]** Right before step 1, run `npm run check:hosted` (`docs/environment.md`, "Hosted config
      check") and fix every mismatch. On the first deploy the only one to expect is the captcha, if it is not on
      yet (section 4). Step 9 runs the check again with the captcha on.

In this order:

1. [ ] Deploy, or redeploy if Vercel already built: `NEXT_PUBLIC_` values are fixed at build time.
2. [ ] Contentful → Settings → Webhooks: `POST https://<site>/api/revalidate`, header
       `x-contentful-webhook-secret`, triggers Entry and Asset → Publish and Unpublish.
3. [ ] Sign up with the owner's account and confirm the email.
4. [ ] Make it the admin in the SQL editor, and check that one row was inserted:
       `insert into public.admins (user_id) select id from auth.users where email = '<owner email>';`
5. [ ] **[hardening]** At once, open `/admin/verify` and enrol the authenticator app. Until then anyone with the
       owner's password could enrol theirs.
6. [ ] **[hardening]** Vercel Firewall, per IP, counting Server Action POSTs only: 10 per minute on `/login`
       and `/signup`, 60 per minute on all paths. Both rules need the Pro plan; on Hobby, only the one the owner
       chose.
7. [ ] **[hardening]** Check that the captcha works, and only then raise Supabase's Rate Limits, per 5 minutes:
       sign-ups and sign-ins 300, token verifications 300, token refreshes 1800.
8. [ ] On `/admin/home`, choose the poems and authors for the home page.
9. [ ] **[hardening]** Run the hosted configuration check script (group 11) and fix every mismatch.

## 7. Checks on the live site

- [ ] **[hardening]** On the same day, run section 1 of `docs/security-post-deploy.md`: it confirms the
      protections on the hosted stack.
- [ ] `/about` and `/privacy` open.
- [ ] **[web-analytics]** As a guest: the report goes to `/_vercel/insights/view`, visits and countries appear in
      the dashboard, addresses carry no query, no analytics cookie or storage entry appears. Signed in as the admin,
      no report is sent (`docs/environment.md`, Web Analytics).
- [ ] Publish an edited home title in Contentful: the next load of `/` shows it. This proves the webhook and its
      secret (`docs/deferred.md`, `add-contentful-home-greeting` 9.5).
- [ ] **[hardening]** Sign in with Google, return after more than an hour, and you are still signed in
      (`docs/deferred.md`, `pre-deploy-security-hardening` 4.5).
- [ ] Sign up, sign in, sign in with Google, and one full password recovery.
- [ ] One contact form message arrives in Telegram.
- [ ] Upload one author photo and one poem illustration; both show.
- [ ] Create, edit and delete a poem.
- [ ] One warning and one block notice to an address you control (`docs/deferred.md`,
      `admin-violations-feedback` 6.4).
- [ ] A blocked account: the in-app run and the direct call (`docs/environment.md`, Password recovery, step 4).
- [ ] The hosted half of the admin check (`docs/deferred.md`, `admin-moderation` 2.8).
- [ ] `/` signed out in both themes at 360, 768 and 1280 px: the hero text reads over the photo.
- [ ] `/robots.txt`, `/sitemap.xml` and one poem page's `<head>` use the production address, not `localhost`.
- [ ] Submit the sitemap in Google Search Console and Yandex Webmaster.
- [ ] Share a poem link in Telegram, VK and WhatsApp and check the card (`docs/deferred.md`, `seo-metadata` 6.5).
- [ ] **[hardening]** Scan the `/admin/verify` QR code with a phone app, if not done during enrolment.
- [ ] **[hardening]** Sentry's Issues list receives errors from the live site, and an event shows no address, cookie,
      query string; the error message arrives with such values masked. No alert rules are set up, so look there
      yourself. Rollback: remove
      `NEXT_PUBLIC_SENTRY_DSN` and redeploy.
- [ ] **[hardening]** The hosting logs show a security line after a wrong password:
      `{"kind":"security","event":"sign-in-failed","source":"auth"}`.

## Owner decisions still open

The code carries an assumed answer for each; confirm or change it. Where the named change's `proposal.md` has an
"Open Questions" entry, it holds the full text (archived changes are in `openspec/changes/archive/`).

- [ ] The Russian wording of the recovery letter and of the recovery notices (`password-recovery`).
- [ ] The texts on the home page, the hero image and the hero photo in Contentful (`home-page-sections`,
      `home-contentful-content`).
- [x] The production address (`seo-metadata`): Vercel's `*.vercel.app` one, so `SITE_URL` is not set (owner,
      2026-12-04; a custom domain, if ever, not soon). If one is added, redeploy, set `SITE_URL` if the pages do
      not show the new address, and update the settings tied to the host: Supabase's Site URL and Redirect URLs,
      the Turnstile widget, the Contentful webhook, Sentry's "Allowed Domains" and `EXPECTED_SITE_URL` of the
      hosted configuration check. The address check in section 7 still applies.
- [ ] The Vercel plan: Pro, for both Firewall rate rules of section 6, or Hobby, which allows one rate-limiting rule
      per project, and then which rule to keep.
- [ ] The "Confirm sign up" letter: unlike the recovery letter, the repository has no template for it, so the
      hosted project sends Supabase's default English text unless its subject and body are written in the dashboard
      (section 4 sets only its link).
- [ ] The admin's texts and **the emails users receive** (`admin-moderation`, `admin-violations-feedback`), in
      `src/features/admin/model/`: `email-copy.constants.ts` (draft wording), `warning-copy.ts`,
      `action-notice-copy.ts` and `admin-messages.ts`.
- [x] **[hardening]** Russian law on cross-border data transfer (152-FZ): not treated as applicable (owner,
      2026-11-30; no lawyer consulted). Extended on 2026-12-04 to the assistant reading production error events
      ([ADR 0032](decisions/0032-assistant-connected-services-are-read-only.md)).

## Recommended, not blocking

- [ ] GitHub → Settings → Security: turn on Dependabot alerts. The audit in CI runs only when code is pushed.
- [ ] The assistant's SonarQube connection: check that its read-only header is honoured (`docs/environment.md`,
      Deploy checklist, Assistant connection; `docs/deferred.md`, `assistant-mcp-reports` 4.2). It concerns the
      assistant's tooling, not the site.
- [ ] In the weeks after the deploy, work through the rest of `docs/security-post-deploy.md` (section 2 onwards).
- [ ] **[hardening]** Sentry's "Allowed Domains": limit browser events to the production address. The DSN is public,
      so anyone can otherwise post events to the project.
- [ ] Readable stack traces in Sentry: upload source maps at build time. A separate small change (it adds a secret
      token to the build and gives Sentry the source); not decided yet.
