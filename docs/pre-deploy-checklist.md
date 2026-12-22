# Pre-deploy checklist (first production deploy)

The order of work for the first deploy, on Vercel (ADR 0017) with a hosted Supabase project. This file says
**what to do and in which order**; the exact values and the reasons are in `docs/environment.md`. Where the two
disagree, `docs/environment.md` wins: fix this file.

Written 2026-11-28, updated 2026-11-30 (error tracker, group 7), 2026-12-04 (owner decisions; the security
change is merged; the cookie section of the privacy policy) and 2026-12-15 (review against the project: the
Node.js version, the Hobby plan's rule limit, the owner's checks by hand, the illustration size migration) and
2026-12-18 (web analytics in `main`; the owner's checks by hand that were kept only in the progress notes) and
2026-12-19 (the launch has Google sign-in only and no email, ADR 0036) and 2026-12-22 (the owner's platform
decisions of 2026-12-18, the deploy-preparation code still to land, the backup in section 8, a regression run of
`main`). Items marked **[hardening]** belong to the change `pre-deploy-security-hardening`, in `main` since
2026-12-02; their details are in `docs/environment.md`.

The first deploy runs on **Vercel Hobby** and **Supabase Free** (owner, 2026-12-18), both in Frankfurt: Vercel's
Function Region `fra1` and the Supabase region `eu-central-1`. The free plans set limits the steps below account
for: Vercel Functions take request bodies up to 4.5 MB and allow one Firewall rate-limiting rule per project;
Supabase Free pauses a project after a week of low activity and keeps no backups.

| When | Sections |
| --- | --- |
| Before the production build | 0 to 5 (captcha protection in 4 is switched on with the deploy itself), and "Owner decisions still open" |
| Deploy and the first hour, in order | 6 |
| After the deploy | 7, then the first backup (8), then "Recommended, not blocking" |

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
- [x] The dev server's warning about a missing React `key` on the home page is fixed, or judged harmless.
      Judged harmless on 2026-12-18: it appears only in development and comes from an element passed as a prop
      through the `"use cache"` `HomeSections`, which is the documented interleaving pattern.
- [x] `pre-deploy-bug-fixes` (PR #412: the owner's trail reads no title before the session check, long words wrap)
      and `long-title-overflow` (PR #417: titles at most 60 characters, long titles and names capped in lists) are
      in `main`. The migration `20261221120000_title_limit_60.sql` is applied by the push in section 3; on an empty
      project it cuts nothing.
- [ ] The **deploy-preparation** change is in `main` (not proposed yet; the owner's decisions of 2026-12-18):
  - [ ] `vercel.json`: only `main` builds (no preview deployments), and `regions: ["fra1"]`. Vercel's default
        Function Region is `iad1` (Washington), an ocean away from the Frankfurt database.
  - [ ] `engines.node` 24 in `package.json`, so Vercel cannot build on its own default (Node 26 as of 2026-12-15).
  - [ ] Uploads lowered to **4 MB**: `IMAGE_MAX_BYTES`, the two «не больше 5 МБ» messages and
        `serverActions.bodySizeLimit` in `next.config.ts`. Until then a photo or illustration between 4.5 and 5 MB
        passes the app's check and is refused by Vercel before the app sees it. The buckets' 5 MiB limit stays.
  - [ ] A daily keep-alive workflow in GitHub Actions that reads one row through the public Supabase API with the
        publishable key only, so the Free project is not paused. GitHub turns off a schedule in a repository with no
        commit for 60 days.
  - [ ] ADR 0017 amended: no preview deployments, so no preview addresses in Supabase's Redirect URLs.
- [ ] `main` is green in CI, and `npm run deps:audit` passes on the day of the deploy. Optional: take the patch
      and minor upgrades `npm run deps:outdated` lists (12 on 2026-12-22, `next` 16.5.3 among them) as a chore run
      first.

### Defects from the regression run of 2026-12-22

A full run on `main` (`f0fa6a6e`; typecheck, lint, unit tests, knip, audit, build, pgTAP, the recorded browser
scenarios, a scripted pass over the production build) failed nothing. It found eight defects; each has a decision
below. The deploy waits on 1 to 4 only.

| # | Defect | Severity | Decision |
| --- | --- | --- | --- |
| 1 | A photo or illustration between 4.5 and 5 MB passes the app's check and is refused by Vercel (4.5 MB body limit) | High | Before the deploy: the 4 MB item of deploy-preparation above |
| 2 | Supabase Free pauses the project after a quiet week, and nothing keeps it awake | High | Before the deploy: the keep-alive item of deploy-preparation above |
| 3 | No `vercel.json`: functions run in `iad1` (Washington), far from the Frankfurt database, and every branch builds a preview | Medium | Before the deploy: the `vercel.json` item of deploy-preparation above |
| 4 | No `engines.node`: Vercel builds on its default Node 26, not 24 | Medium | Before the deploy: the `engines.node` item of deploy-preparation above; until it lands, the Node.js 24.x setting in section 1 covers it |
| 5 | `/admin/verify` once logged `[admin] read second factor failed: AuthSessionMissingError (unknown)` (the read in `src/features/admin/dal/totp.ts`); the error tracker receives an `unknown` failure, so this is a false event (seen once in 89 parallel scenarios on the dev server, not reproduced) | Low | After the deploy, a chore run with a test: treat it as "not signed in", which is not reported. Not blocking: the page shows the session notice and touches no data |
| 6 | `supabase/config.toml` uses keys Supabase CLI 3 marks as deprecated (`auth.email.enable_signup`, `auth.sms.enable_signup`) or unknown (`experimental.pgdelta.enable_confirmations`) | Low | After the deploy, a chore run, before moving to CLI 4. The hosted project never reads this file |
| 7 | 12 package upgrades available (7 patch, 5 minor), `next` 16.5.3 among them; no advisory | Low | Optional before the deploy, as a chore run (the owner runs the install); otherwise after it |
| 8 | The deploy docs lagged behind the decisions of 2026-12-18 | Low | Fixed by `chore/deploy-guide-refresh` (this file, `docs/environment.md`, `README.md`) |

Checks by hand that the recent changes left to the owner (a real browser or phone, not the assistant's):

- [ ] The header logo in Firefox under the dark colour scheme, and the tab icon in a real tab, light and dark browser
      themes (`docs/deferred.md`, `vintage-design-upgrade` 6.1).
- [ ] The captcha and the theme button on a real phone (`ui-polish-and-theme-switcher`).
- [ ] The phone menu on a real iPhone (`responsive-header-and-layout-polish`).
- [ ] The hover states and the pen cursor (`url(/cursor-pen.svg)`) on a production build (`vintage-design-upgrade`).
- [ ] A poem with a landscape illustration at 412 px width: the picture is whole and the text does not move while
      it loads (`web-vitals-and-search-visibility`; the local storage had no landscape file).

## 1. Accounts and services to create

- [ ] A hosted Supabase project on the Free plan, region `eu-central-1` (Frankfurt): the region cannot be changed
      later. Keep the database password in a password manager; the hosted check and the backups ask for it.
- [ ] A Vercel project for this repository, on the Hobby plan. Note its production address. A connected repository
      deploys `main` to production by itself, so a build can go out before steps 2 to 5 are done: connect it late,
      or keep the address private until step 6 and redeploy then. Check the Deployments tab right after the import.
- [ ] Node 24: `package.json` sets `engines.node` to `24.x`, the major of `.nvmrc` and CI, and Vercel builds with it
      whatever its own default (Node 26 as of 2026-12-15) or the project's Settings → Build and Deployment →
      Node.js Version say. Nothing to set; after the first build, look at that setting and at the Node version the
      build ran on.
- [ ] The Function Region is `fra1`: `vercel.json` sets it, so nothing to set; look under Settings → Functions after
      the first build.
- [ ] **[web-analytics]** In that project, Analytics → Enable, before the deploy of step 6.
- [ ] A Contentful space and a Content Delivery API token.
- [ ] A Google Cloud OAuth consent screen and a "Web application" client, redirect URI
      `https://<project-ref>.supabase.co/auth/v1/callback`.
- [ ] Publish that consent screen: Google Auth Platform → Audience → Publish app, from "Testing" to "In production".
      In "Testing" only the listed test users can sign in.
- [ ] A Telegram bot and the chat id for the contact form.
- No domain, SMTP sender or Resend account: the launch sends no email (`docs/environment.md`, Email delivery). The
  built-in Supabase sender would reach only the organisation's members, at most 2 letters an hour.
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
- [ ] The About page's rules: paste them from [`docs/launch-texts.md`](launch-texts.md).
- [ ] The privacy policy (the `privacy_policy` entry): paste it from [`docs/launch-texts.md`](launch-texts.md). It
      names Sentry, Cloudflare Turnstile and Vercel Web Analytics, says that only necessary cookies are set and that
      data is processed abroad, and promises no letters.

## 3. Database

Push every migration **before** the app ships. On an empty project one command applies them all in order.

- [ ] Link the CLI to the hosted project (`npx supabase login`, then `npx supabase link --project-ref <ref>`),
      then `npx supabase db push --remote=<ref>` (a bare `db push` acts on the local stack since CLI 3). Never add
      `--include-seed`. An empty project needs no backup before this first push; every later push onto a project
      with readers' data needs one first (section 8).
- [ ] Start the keep-alive workflow (`keep-alive.yml`) right after the push: the free project's quiet week begins
      when it is created, not when the site goes live. In the repository's Settings → Secrets and variables →
      Actions → Variables, add the variables `SUPABASE_URL` (the project's `https://<ref>.supabase.co`) and
      `SUPABASE_PUBLISHABLE_KEY` (the `sb_publishable_…` key; the run refuses any other key). Then run the workflow by
      hand (Actions → Keep-alive → Run workflow): its log shows `keep-alive: status 200`, not the "not configured"
      notice (`docs/environment.md`, Keep-alive).
- [ ] Both buckets (`author-photos`, `poem-illustrations`) are public, 5 MiB, `image/png` and `image/jpeg`.
- [ ] **[hardening]** The push created these (SQL editor queries are in `docs/environment.md`):
  - [ ] trigger `only_admins_get_a_factor` on `auth.mfa_factors`;
  - [ ] trigger `cap_author_folder_objects` on `storage.objects`;
  - [ ] policy `image buckets take the plain upload only` on `storage.objects`.

## 4. Supabase dashboard

- [ ] URL Configuration: Site URL is the production address.
- [ ] Redirect URLs, exact, no `**` and no `localhost`: only `<site>/auth/callback?from=sign-in` and
      `<site>/auth/callback?from=sign-up`. The hosted config check fails on any extra entry.
- [ ] Providers → Google: enabled, with the client id and secret. "Allow new users to sign up" on.
- [ ] Hooks → Before User Created: Postgres function `public.reject_banned_signup`.
- [ ] **[hardening]** Providers → Email, password settings: minimum length 12; lowercase, uppercase, digits and
      symbols; "Secure password change" on; "Require current password" on if offered. The hosted check compares them.
- [ ] Providers → Email: then turn the provider **off**. No letter template and no SMTP sender.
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
| `EMAIL_DELIVERY_ENABLED` | build and runtime | **leave unset**: the launch sends no email |
| `RESEND_API_KEY`, `EMAIL_FROM` | runtime | not for the launch |
| `SITE_URL` | build and runtime | only if the address differs from Vercel's production URL |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | build and runtime | **[hardening]** |
| `TURNSTILE_SECRET_KEY` | runtime | **[hardening]** |
| `NEXT_PUBLIC_SENTRY_DSN` | build and runtime | **[hardening]**, the Sentry project's DSN; unset means off |

No `SENTRY_AUTH_TOKEN`: source maps are not uploaded, so browser stack traces in Sentry show minified code.

- [ ] Every required variable above, and each optional one you need, is set in Vercel's Production environment
      before the build, with no quotes around the value.
- [ ] Each variable above is saved for Production only, with Preview and Development unticked, and in the project's
      Settings → Security, Git Fork Protection stays on. `vercel.json` decides for this repository's own branches
      only; Vercel holds a pull request from a fork until you authorize it, so a fork cannot build with these values
      (ADR 0037).
- [ ] `.env.example` names each variable the app reads, without values.

## 6. Deploy and the first hour

- [ ] **[hardening]** Right before step 1, run `npm run check:hosted` (`docs/environment.md`, "Hosted config
      check") and fix every mismatch. On the first deploy the only one to expect is the captcha, if it is not on
      yet (section 4). Step 9 runs the check again with the captcha on.

In this order:

1. [ ] Deploy, or redeploy if Vercel already built: `NEXT_PUBLIC_` values are fixed at build time.
2. [ ] Contentful → Settings → Webhooks: `POST https://<site>/api/revalidate`, header
       `x-contentful-webhook-secret`, triggers Entry and Asset → Publish and Unpublish.
3. [ ] Sign up on `/signup` with the owner's Google account.
4. [ ] Make it the admin in the SQL editor, and check that one row was inserted:
       `insert into public.admins (user_id) select id from auth.users where email = '<owner email>';`
5. [ ] **[hardening]** At once, open `/admin/verify` and enrol the authenticator app. Until then anyone with the
       owner's password could enrol theirs.
6. [ ] **[hardening]** Vercel Firewall, one rate-limiting rule (the Hobby plan allows one): per IP, counting
       Server Action POSTs only, 60 per minute on all paths. The owner chose it on 2026-12-18 because it also covers
       the contact form, which has no other per-IP limit besides the captcha; the 10-per-minute rule on `/login` and
       `/signup` is left out (the captcha and Supabase's own limits cover them).
7. [ ] **[hardening]** Check that the captcha works (the contact form), and only then raise Supabase's Rate Limits,
       per 5 minutes: token refreshes 1800.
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
- [ ] `/login` and `/signup` offer Google only, with no email or password field; sign up and sign in with Google.
- [ ] Direct calls to Supabase Auth for password sign-up, password sign-in and recovery are each refused with
      the expected error code (`docs/environment.md`, Launch without email). **An accepted call stops the launch.** This proves the captcha;
      only `npm run check:hosted` proves the Email provider is off.
- [ ] One contact form message arrives in Telegram.
- [ ] Upload one author photo and one poem illustration; both show.
- [ ] Create, edit and delete a poem.
- [ ] A blocked and a banned throwaway account, all steps of `docs/environment.md`, Blocked account, on the live
      site: the refused Google sign-in, the direct call with a token from before the block, and the ban hook.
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
- [ ] **[hardening]** The hosting logs show a security line after the blocked account's sign-in above:
      `{"kind":"security","event":"sign-in-failed","source":"auth"}`.
- [ ] Only `main` deploys, in Frankfurt (`vercel.json`, ADR 0037): push a throwaway branch with one small commit (for
      example `chore/deploy-check`) and open a pull request from it; Vercel's Deployments tab shows no deployment for
      either. Delete the branch. The production deployment's functions run in `fra1` (its details page, or
      Settings → Functions).
- [ ] The keep-alive workflow (`keep-alive.yml`, set up in section 3 with `SUPABASE_URL` and
      `SUPABASE_PUBLISHABLE_KEY`) ran on schedule on the first day (GitHub → Actions → Keep-alive; 00:17, 06:17, 12:17
      and 18:17 UTC): every run is green and shows `status 200`. A day may bring three: GitHub can drop a run at a
      busy time.

## 8. Backup

Supabase Free keeps no backups, so the owner makes them by hand (owner, 2026-12-18): **right after the first
deploy, once a week, and before every `db push` onto a project that holds readers' data**. They stay on the
owner's machine, in an encrypted folder (on macOS, an encrypted disk image), never in the repository, in GitHub or
in an unencrypted cloud folder: the data dump holds readers' emails, sign-in records, refresh tokens and the
admin's second-factor secret. A scheduled dump in CI was rejected for the same reason (the database password
would live in CI secrets, the dumps in GitHub storage).

- [ ] Open the encrypted folder and make a new dated one inside it, `<dated folder>` below.
- [ ] The database, in three files (the CLI asks for the database password, or reads `SUPABASE_DB_PASSWORD` from
      the shell):

      ```sh
      npx supabase db dump --remote=<ref> --role-only -f <dated folder>/roles.sql
      npx supabase db dump --remote=<ref> -f <dated folder>/schema.sql
      npx supabase db dump --remote=<ref> --data-only --use-copy -f <dated folder>/data.sql
      ```

- [ ] The uploaded pictures, which a database dump does not hold (Supabase CLI storage commands are
      experimental; if one fails, download the two buckets from the Storage page of the dashboard instead):

      ```sh
      npx supabase storage cp -r ss:///author-photos <dated folder>/author-photos --remote=<ref> --experimental
      npx supabase storage cp -r ss:///poem-illustrations <dated folder>/poem-illustrations --remote=<ref> --experimental
      ```

- [ ] Check that none of the files is empty, and that `data.sql` names the `public.poems` table.
- [ ] Close the encrypted folder. Keep the last four weekly backups and the one before each migration.
- A restore into a new project (Supabase's backup and restore guide), with `<connection string>` from the new
  project's Connect panel: `psql --single-transaction --variable ON_ERROR_STOP=1 --file roles.sql --file
  schema.sql --command 'SET session_replication_role = replica' --file data.sql --dbname "<connection string>"`,
  then the pictures back into their buckets under the same paths. A recursive `storage cp` into a bucket that
  exists nests the local folder's name, so compare the paths with `npx supabase storage ls` before and after. A
  rollback of the app alone needs no backup: Vercel → Deployments → the previous production
  deployment → Instant Rollback.

## Owner decisions still open

The code carries an assumed answer for each; confirm or change it. Where the named change's `proposal.md` has an
"Open Questions" entry, it holds the full text (archived changes are in `openspec/changes/archive/`).

- The wording of the letters (recovery, "Confirm sign up", the admin's warning and action emails) is not needed for
  the launch; decide it when email delivery is turned on.
- [ ] The texts on the home page, the hero image and the hero photo in Contentful (`home-page-sections`,
      `home-contentful-content`).
- [x] The production address (`seo-metadata`): Vercel's `*.vercel.app` one, so `SITE_URL` is not set (owner,
      2026-12-04; a custom domain, if ever, not soon). If one is added, redeploy, set `SITE_URL` if the pages do
      not show the new address, and update the settings tied to the host: Supabase's Site URL and Redirect URLs,
      the Turnstile widget, the Contentful webhook, Sentry's "Allowed Domains" and `EXPECTED_SITE_URL` of the
      hosted configuration check. The address check in section 7 still applies.
- [x] The plans and regions (owner, 2026-12-18): Vercel Hobby with Function Region `fra1`, Supabase Free in
      `eu-central-1`; one Firewall rule, 60 Server Action POSTs per minute per IP on all paths (section 6).
- [x] The free-plan limits (owner, 2026-12-18): uploads lowered to 4 MB, a daily keep-alive ping against pausing,
      backups by hand (section 8), only `main` builds on Vercel, Node 24 through `engines`. The code half is the
      deploy-preparation change of section 0.
- [ ] The admin's texts (`admin-moderation`, `admin-violations-feedback`), in `src/features/admin/model/`:
      `admin-messages.ts`.
- [x] **[hardening]** Russian law on cross-border data transfer (152-FZ): not treated as applicable (owner,
      2026-11-30; no lawyer consulted). Extended on 2026-12-04 to the assistant reading production error events
      ([ADR 0032](decisions/0032-assistant-connected-services-are-read-only.md)).

## Recommended, not blocking

- [ ] Defect 5 of the regression run (section 0): `AuthSessionMissingError` on `/admin/verify` counts as "not
      signed in", with a test, so the error tracker gets no false event.
- [ ] Defect 6 of the regression run (section 0): replace the deprecated and unknown keys in
      `supabase/config.toml` before moving to Supabase CLI 4.
- [ ] GitHub → Settings → Security: turn on Dependabot alerts. The audit in CI runs only when code is pushed.
- [ ] The assistant's SonarQube connection: check that its read-only header is honoured (`docs/environment.md`,
      Deploy checklist, Assistant connection; `docs/deferred.md`, `assistant-mcp-reports` 4.2). It concerns the
      assistant's tooling, not the site.
- [ ] In the weeks after the deploy, work through the rest of `docs/security-post-deploy.md` (section 2 onwards).
- [ ] **[hardening]** Sentry's "Allowed Domains": limit browser events to the production address. The DSN is public,
      so anyone can otherwise post events to the project.
- [ ] Readable stack traces in Sentry: upload source maps at build time. A separate small change (it adds a secret
      token to the build and gives Sentry the source); not decided yet.
