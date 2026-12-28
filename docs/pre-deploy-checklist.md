# Pre-deploy checklist (first production deploy)

The order of work for the first deploy, on Vercel (ADR 0017) with a hosted Supabase project. This file says
**what to do and in which order**; the exact values and the reasons are in `docs/environment.md`. Where the two
disagree, `docs/environment.md` wins: fix this file.

Written 2026-11-28, updated 2026-11-30 (error tracker, group 7), 2026-12-04 (owner decisions; the security
change is merged; the cookie section of the privacy policy) and 2026-12-15 (review against the project: the
Node.js version, the Hobby plan's rule limit, the owner's checks by hand, the illustration size migration) and
2026-12-18 (web analytics in `main`; the owner's checks by hand that were kept only in the progress notes) and
2026-12-19 (the launch has Google sign-in only and no email, ADR 0036) and 2026-12-22 (the owner's platform
decisions of 2026-12-18, the backup in section 8, a regression run of `main`) and 2026-12-23
(`deploy-preparation` is in `main`; the regression defects checked again) and 2026-12-28 (the first deploy is done:
the finished steps are ticked, and section 7 lists what is only half checked). Items marked **[hardening]** belong to the change `pre-deploy-security-hardening`, in `main` since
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
- [x] The **deploy-preparation** change (the owner's decisions of 2026-12-18) is in `main` (PR #423, 2026-12-22):
  - [x] `vercel.json` (PR #420): only `main` builds (no preview deployments), and `regions: ["fra1"]`.
  - [x] `engines.node` `24.x` in `package.json` (PR #420).
  - [x] Uploads lowered to **4 MB** (PR #419): the browser refuses a larger file before it is sent, and the Server
        Action body limit is `4.5mb`. The buckets' 5 MiB limit stays.
  - [x] The keep-alive workflow (PR #421): four reads a day with the publishable key only. It runs on `main` already
        and reads nothing until section 3 sets its two variables.
  - [x] ADR 0017 amended, and ADR 0037: only `main` deploys, in Frankfurt.
- [x] `main` is green in CI, and `npm run deps:audit` passes on the day of the deploy. Optional: take the patch
      and minor upgrades `npm run deps:outdated` lists (on 2026-12-23: `lucide-react` 1.96.0 and `supabase` 3.8.0) as
      a chore run first.

### Defects from the regression run of 2026-12-22

A full run on `main` (`f0fa6a6e`) failed nothing and found eight defects. They were checked again on 2026-12-23
on `main` `67f8b77f`: typecheck, lint, 6598 unit tests (2 skipped by design), build, knip, audit and 971 pgTAP tests
pass, and all 89 recorded browser scenarios pass with one worker. No open defect blocks the deploy. What a fix does
on Vercel or a hosted Supabase project is not checked yet: none exists; section 7 covers it.

| # | Defect | Severity | State on 2026-12-23 |
| --- | --- | --- | --- |
| 1 | A photo or illustration between 4.5 and 5 MB passed the app's check and would be refused by Vercel (4.5 MB body limit) | High | Fixed (PR #419): 4 MB, checked in the browser before sending |
| 2 | Supabase Free pauses the project after a quiet week, and nothing kept it awake | High | Fixed in code (PR #421); works once the two repository variables are set (section 3) |
| 3 | No `vercel.json`: functions would run in `iad1` (Washington) and every branch would build a preview | Medium | Fixed (PR #420) |
| 4 | No `engines.node`: Vercel would build on its default Node 26 | Medium | Fixed (PR #420) |
| 5 | `/admin/verify` can log `[admin] read second factor failed: AuthSessionMissingError (unknown)` (the read in `src/features/admin/dal/totp.ts`), a false event for the error tracker | Low | Open. Seen again on 2026-12-23 in a parallel scenario run, not in the one-worker run. After the deploy, a chore run with a test: treat it as "not signed in", which is not reported. The page shows the session notice and touches no data |
| 6 | `supabase/config.toml` uses keys Supabase CLI 3 marks as deprecated (`auth.email.enable_signup`, `auth.sms.enable_signup`) or unknown (`experimental.pgdelta.enable_confirmations`) | Low | Open. After the deploy, a chore run, before moving to CLI 4. The hosted project never reads this file |
| 7 | 12 package upgrades available, `next` 16.5.3 among them | Low | Done (PR #424). Two newer minor releases on 2026-12-23, optional (above) |
| 8 | The deploy docs lagged behind the decisions of 2026-12-18 | Low | Fixed (PR #418) |

With the default parallel workers, 3 offline and form-validation scenarios failed once on 2026-12-23: their button
waits for the captcha script longer than 5 seconds under load. All three pass one at a time. A test weakness, not a
site defect.

Checks by hand that the recent changes left to the owner (a real browser or phone, not the assistant's):

- [x] The header logo in Firefox under the dark colour scheme, and the tab icon in a real tab, light and dark browser
      themes (`docs/deferred.md`, `vintage-design-upgrade` 6.1).
- [x] The captcha and the theme button on a real phone (`ui-polish-and-theme-switcher`; the live site, 2026-12-28).
- [x] The phone menu on a real iPhone (`responsive-header-and-layout-polish`; the live site on the owner's phone,
      2026-12-28, its model not recorded).
- [x] The hover states and the pen cursor (`url(/cursor-pen.svg)`) on a production build (`vintage-design-upgrade`).
- [x] A poem with a landscape illustration at 412 px width: the picture is whole and the text does not move while
      it loads (`web-vitals-and-search-visibility`; the local storage had no landscape file).

## 1. Accounts and services to create

- [x] A hosted Supabase project on the Free plan, region `eu-central-1` (Frankfurt): the region cannot be changed
      later. Keep the database password in a password manager: the hosted check may ask for it, and a restore needs it.
- [x] A Vercel project for this repository, on the Hobby plan. Note its production address. A connected repository
      deploys `main` to production by itself, so a build can go out before steps 2 to 5 are done: connect it late,
      or keep the address private until step 6 and redeploy then. Check the Deployments tab right after the import.
- [x] Node 24: `package.json` sets `engines.node` to `24.x`, the major of `.nvmrc` and CI, and Vercel builds with it
      whatever its own default (Node 26 as of 2026-12-15) or the project's Settings → Build and Deployment →
      Node.js Version say. Nothing to set; after the first build, look at that setting and at the Node version the
      build ran on.
- [x] The Function Region is `fra1`: `vercel.json` sets it, so nothing to set; look under Settings → Functions after
      the first build.
- [x] **[web-analytics]** In that project, Analytics → Enable, before the deploy of step 6.
- [x] A Contentful space and a Content Delivery API token.
- [x] A Google Cloud OAuth consent screen and a "Web application" client, redirect URI
      `https://<project-ref>.supabase.co/auth/v1/callback`.
- [x] Publish that consent screen: Google Auth Platform → Audience → Publish app, from "Testing" to "In production".
      In "Testing" only the listed test users can sign in.
- [x] A Telegram bot and the chat id for the contact form.
- No domain, SMTP sender or Resend account: the launch sends no email (`docs/environment.md`, Email delivery). The
  built-in Supabase sender would reach only the organisation's members, at most 2 letters an hour.
- [x] **[hardening]** A Cloudflare Turnstile widget for the site's host.
- [x] **[hardening]** A Sentry project with the Next.js platform (created 2026-11-30).
- [x] **[hardening]** In that project's settings, Security & Privacy: "Prevent Storing of IP Addresses" on. The
      app cannot strip what Sentry adds on receipt (done by the owner, 2026-11-30).
- [x] **[hardening]** Delete the two test issues sent on 2026-11-30 (done by the owner).

## 2. Contentful content

- [x] Content type `tag` (`name`, `slug`) and one published entry per genre.
- [x] One published Home banner entry (`homeBanner`) and the Greeting entries `about_project_home` and
      `call_to_action_signup`.
- [x] Published `greeting` entries (`key`, `title`, `message`) with the keys `about_page` and
      `privacy_policy`. Without them `/about` and `/privacy` show the error screen.
- [x] The About page's rules: paste them from [`docs/launch-texts.md`](launch-texts.md).
- [x] The privacy policy (the `privacy_policy` entry): paste it from [`docs/launch-texts.md`](launch-texts.md). It
      names Sentry, Cloudflare Turnstile and Vercel Web Analytics, says that only necessary cookies are set and that
      data is processed abroad, and promises no letters.

## 3. Database

Push every migration **before** the app ships. On an empty project one command applies them all in order.

- [x] Link the CLI to the hosted project (`npx supabase login`, then `npx supabase link --project-ref <ref>`),
      then `npx supabase db push --remote=<ref>` (a bare `db push` acts on the local stack since CLI 3). Never add
      `--include-seed`. An empty project needs no backup before this first push; every later push onto a project
      with readers' data needs one first (section 8).
- [x] Start the keep-alive workflow (`keep-alive.yml`) right after the push: the free project's quiet week begins
      when it is created, not when the site goes live. In the repository's Settings → Secrets and variables →
      Actions → Variables, add the variables `SUPABASE_URL` (the project's `https://<ref>.supabase.co`) and
      `SUPABASE_PUBLISHABLE_KEY` (the `sb_publishable_…` key; the run refuses any other key). Then run the workflow by
      hand (Actions → Keep-alive → Run workflow): its log shows `keep-alive: status 200`, not the "not configured"
      notice (`docs/environment.md`, Keep-alive).
- [x] Both buckets (`author-photos`, `poem-illustrations`) are public, 5 MiB, `image/png` and `image/jpeg`.
- [x] **[hardening]** The push created these (SQL editor queries are in `docs/environment.md`):
  - [x] trigger `only_admins_get_a_factor` on `auth.mfa_factors`;
  - [x] trigger `cap_author_folder_objects` on `storage.objects`;
  - [x] policy `image buckets take the plain upload only` on `storage.objects`.

## 4. Supabase dashboard

- [x] URL Configuration: Site URL is the production address.
- [x] Redirect URLs, exact, no `**` and no `localhost`: only `<site>/auth/callback?from=sign-in` and
      `<site>/auth/callback?from=sign-up`. The hosted config check fails on any extra entry.
- [x] Providers → Google: enabled, with the client id and secret. "Allow new users to sign up" on.
- [x] Hooks → Before User Created: Postgres function `public.reject_banned_signup`.
- [x] **[hardening]** Providers → Email, password settings: minimum length 12; lowercase, uppercase, digits and
      symbols; "Secure password change" on; "Require current password" on if offered. The hosted check compares them.
- [x] Providers → Email: then turn the provider **off**. No letter template and no SMTP sender.
- [x] **[hardening]** Multi-Factor: app authenticator (TOTP) enabled.
- [x] **[hardening]** Attack Protection: captcha on, provider Turnstile, the secret key. Turn it on together
      with the deploy of the app that sends tokens.
- [x] **[hardening]** Storage settings: S3 protocol connection off, no S3 access keys.
- [x] JWT Keys: note the signing mode. **[hardening]** The plan expects asymmetric signing keys.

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

- [x] Every required variable above, and each optional one you need, is set in Vercel's Production environment
      before the build, with no quotes around the value.
- [ ] Each variable above is saved for Production only, with Preview and Development unticked, and in the project's
      Settings → Security, Git Fork Protection stays on. `vercel.json` decides for this repository's own branches
      only; Vercel holds a pull request from a fork until you authorize it, so a fork cannot build with these values
      (ADR 0037).
- [ ] `.env.example` names each variable the app reads, without values.

## 6. Deploy and the first hour

- [x] **[hardening]** Right before step 1, run `npm run check:hosted` (`docs/environment.md`, "Hosted config
      check") and fix every mismatch. On the first deploy the only one to expect is the captcha, if it is not on
      yet (section 4). Step 9 runs the check again with the captcha on.

In this order:

1. [x] Deploy, or redeploy if Vercel already built: `NEXT_PUBLIC_` values are fixed at build time.
2. [x] Contentful → Settings → Webhooks: `POST https://<site>/api/revalidate`, header
       `x-contentful-webhook-secret`, triggers Entry and Asset → Publish and Unpublish.
3. [x] Sign up on `/signup` with the owner's Google account.
4. [x] Make it the admin in the SQL editor, and check that one row was inserted:
       `insert into public.admins (user_id) select id from auth.users where email = '<owner email>';`
5. [x] **[hardening]** At once, open `/admin/verify` and enrol the authenticator app. Until then anyone with the
       owner's password could enrol theirs.
6. [x] **[hardening]** Vercel Firewall, one rate-limiting rule (the Hobby plan allows one): per IP, counting
       Server Action POSTs only (Method equals `POST` and Request Header `Next-Action` exists), 60 per minute on all
       paths. The owner chose it on 2026-12-18 because it also covers
       the contact form, which has no other per-IP limit besides the captcha; the 10-per-minute rule on `/login` and
       `/signup` is left out (the captcha and Supabase's own limits cover them).
7. [x] **[hardening]** Check that the captcha works (the contact form), and only then raise Supabase's Rate Limits,
       per 5 minutes: token refreshes 1800. The field is "Rate limit for sign-ins (PKCE flow, passwords, ID token) and
       token refreshes"; it held 150, which the page also shows as "1800 requests per hour".
8. [x] On `/admin/home`, choose the poems and authors for the home page.
9. [ ] **[hardening]** Run the hosted configuration check script (group 11) and fix every mismatch. Skipped on the
       first deploy (owner, 2026-12-28). The only run was the one before step 1, on 2026-12-26, with the captcha still
       off, so no run without a mismatch is recorded yet.

## 7. Checks on the live site

Half checked on 2026-12-28, so still unticked below (section 1 of `docs/security-post-deploy.md` keeps its own notes):

| Check | Done | Left |
| --- | --- | --- |
| Web analytics | A guest's report goes out without the query; no cookie or storage entry | The dashboard; no report from the admin |
| Contentful publish | The webhook answers 200 in Contentful's Activity log | Watch the very next load of `/` show a new title |
| Google only on `/login` and `/signup` | No password field, Google sign-up works | Sign out and sign in with Google on `/login` |
| Poems | 12 created | Edit one, delete one |
| Share cards | Telegram and WhatsApp show the title and the picture | VK |
| Sentry | A browser error reached the Issues list, the email masked, the query dropped | An error from the server |

- [ ] **[hardening]** On the same day, run section 1 of `docs/security-post-deploy.md`: it confirms the
      protections on the hosted stack.
- [x] `/about` and `/privacy` open.
- [ ] **[web-analytics]** As a guest: the report goes to `/_vercel/insights/view`, visits and countries appear in
      the dashboard, addresses carry no query, no analytics cookie or storage entry appears. Signed in as the admin,
      no report is sent (`docs/environment.md`, Web Analytics).
- [ ] Publish an edited home title in Contentful: the next load of `/` shows it. This proves the webhook and its
      secret (`docs/deferred.md`, `add-contentful-home-greeting` 9.5).
- [ ] **[hardening]** Sign in with Google, return after more than an hour, and you are still signed in
      (`docs/deferred.md`, `pre-deploy-security-hardening` 4.5).
- [ ] `/login` and `/signup` offer Google only, with no email or password field; sign up and sign in with Google.
- [x] Direct calls to Supabase Auth for password sign-up, password sign-in and recovery are each refused with
      the expected error code (`docs/environment.md`, Launch without email). **An accepted call stops the launch.** This
      proves the captcha; that the Email provider is off shows in `npm run check:hosted`, or in `external.email: false`
      of the public `GET <project>/auth/v1/settings`.
- [x] One contact form message arrives in Telegram.
- [x] Upload one author photo and one poem illustration; both show.
- [ ] Create, edit and delete a poem.
- [ ] A blocked and a banned throwaway account, all steps of `docs/environment.md`, Blocked account, on the live
      site: the refused Google sign-in, the direct call with a token from before the block, and the ban hook.
- [ ] The hosted half of the admin check (`docs/deferred.md`, `admin-moderation` 2.8).
- [ ] `/` signed out in both themes at 360, 768 and 1280 px: the hero text reads over the photo.
- [x] `/robots.txt`, `/sitemap.xml` and one poem page's `<head>` use the production address, not `localhost`.
- [ ] Submit the sitemap in Google Search Console and Yandex Webmaster.
- [ ] Share a poem link in Telegram, VK and WhatsApp and check the card (`docs/deferred.md`, `seo-metadata` 6.5).
- [x] **[hardening]** Scan the `/admin/verify` QR code with a phone app, if not done during enrolment.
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
- [x] The keep-alive workflow (`keep-alive.yml`, set up in section 3 with `SUPABASE_URL` and
      `SUPABASE_PUBLISHABLE_KEY`) ran on schedule on the first day (GitHub → Actions → Keep-alive; 00:17, 06:17, 12:17
      and 18:17 UTC): every run is green and shows `status 200`. GitHub starts runs late (hours late on 2026-12-22 and
      23) and can drop one at a busy time, so judge by the day's runs, not by the clock.

## 8. Backup

Supabase Free keeps no backups, so the owner makes them by hand (owner, 2026-12-18): **right after the first
deploy, once a week, and before every `db push` onto a project that holds readers' data**. They stay on the
owner's machine, in an encrypted folder (on macOS, an encrypted disk image), never in the repository, in GitHub or
in an unencrypted cloud folder: the data dump holds readers' emails, sign-in records, refresh tokens and the
admin's second-factor secret. A scheduled dump in CI was rejected for the same reason (the database password
would live in CI secrets, the dumps in GitHub storage).

The commands (macOS, Docker running, the CLI linked to the project). They ask for the password of the encrypted disk
image `~/Documents/PoetryHubBackups.sparsebundle`, kept in the password manager: without it every backup is lost.

| Command | What it does |
| --- | --- |
| `npm run db:backup` | copies the hosted database and the pictures into a new dated folder |
| `npm run db:list` | shows the backups on the disk; one that ends in `.partial` was not finished |
| `npm run db:restore <name>` | replaces the **local** data with one backup |
| `npm run db:pull` | makes a backup and restores it locally |

- No command writes to the hosted project. Bring it back by hand into a new project (last item below).
- The local copy has made-up email addresses and no sessions. `npx supabase db reset` brings the test data back.
- Eject the disk in Finder first if it is open there. Delete old backups by hand; every `db:pull` leaves one too.
- On a new Mac, make the disk once: `hdiutil create -size 2g -type SPARSEBUNDLE -fs APFS -encryption AES-256 -volname
  PoetryHubBackups ~/Documents/PoetryHubBackups.sparsebundle`.

By hand, without the repository, and how the first backup was made: 2026-12-28 (12 poems, 1 photo, 8 illustrations).

- [ ] Open the encrypted folder and make a new dated one inside it, `<dated folder>` below.
- [ ] The database, in three files. Docker must run. After `npx supabase login` the CLI makes a temporary database
      login by itself, so no database password is needed; if that login fails, set `SUPABASE_DB_PASSWORD` in the shell.
      Run the three commands one after another: of two started at once, one failed on 2026-12-28 with `password
      authentication failed`.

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

- [ ] Check that none of the files is empty, and that `data.sql` has rows under its `COPY "public"."poems"` line (the
      dump quotes the names, so a search for `public.poems` does not find it).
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
- [x] The texts on the home page, the hero image and the hero photo in Contentful (`home-page-sections`,
      `home-contentful-content`).
- [x] The production address (`seo-metadata`): Vercel's `*.vercel.app` one, so `SITE_URL` is not set (owner,
      2026-12-04; a custom domain, if ever, not soon). If one is added, redeploy, set `SITE_URL` if the pages do
      not show the new address, and update the settings tied to the host: Supabase's Site URL and Redirect URLs,
      the Turnstile widget, the Contentful webhook, Sentry's "Allowed Domains" and `EXPECTED_SITE_URL` of the
      hosted configuration check. The address check in section 7 still applies.
- [x] The plans and regions (owner, 2026-12-18): Vercel Hobby with Function Region `fra1`, Supabase Free in
      `eu-central-1`; one Firewall rule, 60 Server Action POSTs per minute per IP on all paths (section 6).
- [x] The free-plan limits (owner, 2026-12-18): uploads lowered to 4 MB, a keep-alive read against pausing,
      backups by hand (section 8), only `main` builds on Vercel, Node 24 through `engines`. The code half is in
      `main` (section 0).
- [x] The admin's texts (`admin-moderation`, `admin-violations-feedback`), in `src/features/admin/model/`:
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
