# Environment variables

Read before adding, renaming, or reading an environment variable.

- `.env.example` (committed) lists every variable **by name only** — never put a value in it. Real values live in `.env.local` (git-ignored) and on the hosting platform.
- Contentful: `CONTENTFUL_SPACE_ID`, `CONTENTFUL_ACCESS_TOKEN` (Content Delivery API token), optional `CONTENTFUL_ENVIRONMENT` (defaults to `master`). Server-only: never prefix them with `NEXT_PUBLIC_`.
- They are validated lazily on each call; a missing or malformed value fails as a `config` error naming the variable, never its value.
- `CONTENTFUL_REVALIDATE_SECRET` gates the publish webhook `POST /api/revalidate`, which expires every Contentful-cached fetch (the `contentful` tag) immediately. Unset or empty → the endpoint fails closed with 503. Generate one with `openssl rand -hex 32`, and set the same value in `.env.local`, on the hosting platform, and in the webhook.
- Webhook setup (manual, Contentful → Settings → Webhooks; see design D10 in `openspec/changes/add-contentful-home-greeting/design.md`, or its archived copy): URL `https://<deployed-host>/api/revalidate`, method POST, triggers Entry → Publish and Unpublish **and Asset → Publish and Unpublish** (an editor who swaps the hero photo by publishing the asset alone would otherwise wait for the 60 s cache lifetime), custom header `x-contentful-webhook-secret: <secret>`. Contentful can't reach `localhost`, so test locally with `curl`. To rotate, change the env var and the webhook header together.
- `CONTENTFUL_SPACE_ID` is also read **at build time**: `next.config.ts` derives one `images.remotePatterns` entry from it (`https://images.ctfassets.net/<space id>/**`, `src/shared/config/contentful-image-patterns.ts`), and the home banner accepts an image URL only when it matches the same rule at runtime. Set the same value in the hosting platform's build environment and at runtime. A build without it succeeds but allows no Contentful image; a runtime without it makes the banner read fail as `config`. Either way the hero shows the static photo.
- Home page content in Contentful (`home-contentful-content`; until each is published the page shows its static copy):
  - One **Home banner** entry (API ID `homeBanner`; fields `title` and `description`, a Long text shown as plain-text paragraphs, and `bannerImage`, an asset). If several are published, the most recently published one is used. The hero shows the entry only when the title, description and image are all valid; otherwise it shows the site name, the site description and the shipped photo.
  - **Banner image** guidance: about 2000 px wide, and dark enough under the text. The hero has a 50% black overlay, so the lightest pixel in the middle 60% of the photo's height may be `#ececec` (the value in `docs/design-system.md`); a lighter photo makes the white text hard to read.
  - Two **Greeting** entries, by key: `about_project_home` (the about section's heading and text) and `call_to_action_signup` (the closing invitation's heading and text, shown to signed-out visitors only). The old `home_greeting` entry is no longer read and can be deleted.
- Supabase: `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` (the `sb_publishable_…` key). The server client and the proxy's session refresh read them. They are public by design (the publishable key is meant to be exposed), carry the `NEXT_PUBLIC_` prefix, and are read as literal `process.env.NEXT_PUBLIC_…` accesses, since Next inlines only literal accesses.
  - Only the publishable key is ever used. Never add a secret or service-role key; nothing in `src/` may read one.
  - URL rule: `https://` with any host, or `http://` only for `localhost` / `127.0.0.1` (a local Supabase CLI instance).
  - Validated lazily on each client creation by `getSupabaseConfig()` in `src/shared/lib/supabase/config.ts`; a bad value raises `SupabaseConfigError` naming the variable, never its value.
  - `NEXT_PUBLIC_SUPABASE_URL` is also read **at build time**: `next.config.ts` derives `images.remotePatterns` from it (the `author-photos` and `poem-illustrations` public bucket paths, `src/shared/config/supabase-image-patterns.ts`). A build without it still succeeds but allows no remote image host, so author photos and poem illustrations fail to render; set it in the hosting platform's build environment, not only at runtime.
  - Local stack: `npx supabase start` (needs Docker; reads `supabase/config.toml`; the CLI is a pinned devDependency). `npx supabase status` prints the local API URL and publishable key to copy into `.env.local`; never commit them.
  - Schema changes are versioned migrations in `supabase/migrations/` (`<UTC timestamp>_<name>.sql`; each documents its down migration in a header comment). Locally, `npx supabase db reset` re-creates the database and applies them all; storage buckets are also declared in `supabase/config.toml` for the local stack. At deploy, `npx supabase db push --remote=<ref>` applies new migrations to the remote project, before the app that needs them ships. Name the project in every hosted command (`<ref>` is the project ref you linked): since Supabase CLI 3 a `db push` or `migration list` without `--remote` acts on the local stack and leaves the hosted database unchanged.
  - `supabase/seed.sql` is local test data: six sign-in accounts sharing a placeholder password written in the repo. `npx supabase db reset` loads it locally. Never pass `--include-seed` to a hosted `db push` (`--remote` in any form, bare or with a value, or the older `--linked` or a hosted `--db-url`), never run `supabase bootstrap` against a hosted project, and before turning on Supabase Branching add a `[remotes.<branch>.db.seed] enabled = false` override: each of these loads the seed into a hosted database. Never run `supabase db reset` with `--remote` (bare or `--remote=<ref>`) or the older `--linked`, or with `--db-url` pointing at a hosted database: it wipes that database before seeding it, so the seed's guard against real accounts finds none and passes.
- Email delivery (`email-delivery-flag`; [ADR 0036](decisions/0036-the-site-launches-without-email.md)): `EMAIL_DELIVERY_ENABLED`, server-only, never prefixed with `NEXT_PUBLIC_`. **On only when the value is exactly `true`**; unset, empty or anything else is off. **Production leaves it unset**: the launch has no own domain, so no letter can reach readers (without custom SMTP, hosted Supabase Auth sends letters only to the members of the Supabase organisation, at most 2 an hour, and custom SMTP needs a verified domain).
  - Off: `/login` and `/signup` offer Google only, the four password actions and the `/auth/confirm` link refuse without calling Supabase, `/reset-password` redirects to `/login`, the admin gets no warning action and no moderation letter is attempted. Block, ban and delete still work.
  - On: password sign-in, its letters and the moderation letters work. Local development needs it on (`EMAIL_DELIVERY_ENABLED=true` in `.env.local`) to sign in with the seeded accounts; the tests set it themselves (`vitest.config.mts`, `playwright.config.ts`).
  - `/login` and `/signup` read it **at build time** and the rest at request time: set it for both, and redeploy after a change.
  - The hosted project must match: Email provider **off**, Google provider on, new users allowed to sign up. `npm run check:hosted` expects exactly that. The provider switch stops direct password sign-up and sign-in calls to Supabase Auth, which the app's flag cannot.
  - Turning email on later, in this order: (1) get a domain; (2) set a custom SMTP sender in Supabase and raise its email rate limit; (3) paste both letter templates (the Supabase dashboard setup and Password recovery below); (4) verify the domain in Resend and set `RESEND_API_KEY` and `EMAIL_FROM`; (5) turn the Email provider on, with "Confirm email" on; (6) change the expected `external_email_enabled` in `scripts/hosted-config/compare.mjs`; (7) set `EMAIL_DELIVERY_ENABLED=true` and redeploy; (8) update the privacy policy and the About rules, which say that no letter is sent (`docs/launch-texts.md`).
- Supabase dashboard setup (manual; see the Migration Plan in `openspec/changes/add-supabase-auth/design.md`, or its archived copy):
  1. Authentication → URL Configuration: on the hosted project, the Site URL is the deployed address, and Redirect URLs hold exactly the two Google sign-in addresses (the Google sign-in section below), never `localhost`: `npm run check:hosted` fails on any extra entry. `http://localhost:3000` belongs to the local stack only (`site_url` and `additional_redirect_urls` in `supabase/config.toml`).
  2. Authentication → Providers → Email: minimum password length 12 and required characters "lowercase, uppercase letters, digits and symbols" (ADR 0028), then the provider **off**. The hosted check still compares the password settings, so that turning email on later does not open a weak policy. Leave Authentication → "Allow new users to sign up" on: off, it stops Google sign-up too.
  3. Authentication → Rate Limits: "token refreshes" is the one limit a Google-only launch uses (the Bot protection item of the Deploy checklist has the value). Every code exchange and session refresh reaches Supabase from the server's IP and shares one per-IP budget; forwarding each reader's IP would need a secret key, which this project does not use.
  - Only with email delivery on: Authentication → Emails → "Confirm sign up", the link `href` becomes `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=email`; "Confirm email" on; "sign-ups and sign-ins" raised above the default 30 per 5 minutes, only after the captcha works, since every password sign-in and sign-up runs in a Server Action.
- Bot protection (`pre-deploy-security-hardening`; ADR 0024): Cloudflare Turnstile on sign-in, sign-up, the recovery request and the contact form. **All of these need JavaScript**, and they stay disabled when Cloudflare's script cannot load. With email delivery off the three auth forms are not rendered, so readers meet the captcha only on the contact form; the hosted captcha stays on, as the second barrier for direct calls to Supabase Auth.
  - `NEXT_PUBLIC_TURNSTILE_SITE_KEY`: the widget's public site key, read in the browser as a literal `process.env.NEXT_PUBLIC_…` access, so Next inlines it **at build time**: set it in the hosting platform's build environment. Unset → every guarded form shows «Для отправки формы нужна проверка…» and cannot be sent.
  - `TURNSTILE_SECRET_KEY`: server-only, never prefixed with `NEXT_PUBLIC_`. Only `src/shared/lib/turnstile/` reads it, for the contact form. Unset or malformed → every contact submit shows the failure alert and the server logs `[contact] captcha not checked` with reason `config` (never the value).
  - The auth forms' tokens are verified by Supabase Auth, which holds its own copy of the secret (dashboard; `[auth.captcha]` in `supabase/config.toml` for the local stack).
  - **Never run `npx supabase config push`** against a hosted project: `supabase/config.toml` configures the local stack, and pushing it would carry the always-pass test captcha secret (switching the hosted captcha off without any sign) and the localhost addresses. Schema changes go through `db push --remote=<ref>` only. Before turning on Supabase Branching, add a `[remotes.<branch>.auth.captcha]` override.
  - Local development uses Cloudflare's published test keys, which always pass: site key `1x00000000000000000000AA`, secret `1x0000000000000000000000000000000AA`. Put both into `.env.local`. They are public test values; the real keys never go into the repository. After changing `[auth.captcha]`, restart the stack (`npx supabase stop && npx supabase start`).
- Error tracker (`pre-deploy-security-hardening`; ADR 0029, 0030): Sentry receives unexpected server and browser errors, and nothing else. On the server that includes failures the app catches and answers itself (a database or Contentful outage, a refused secret, a failed best-effort step), as events named `HandledFailure` whose message is the logged line. Expected refusals and the proxy's session check are not sent.
  - `NEXT_PUBLIC_SENTRY_DSN`: the Sentry project's DSN, a public write-only address. Read in the browser as a literal `process.env.NEXT_PUBLIC_…` access, so Next inlines it **at build time**: set it in the hosting platform's build and runtime environment. Unset → the tracker is off and the app behaves the same. Leave it unset locally unless you are checking the tracker.
  - No `SENTRY_AUTH_TOKEN`: source maps are not uploaded, so browser stack traces in Sentry show minified code.
  - Do not run Sentry's setup wizard (`@sentry/wizard`, `sentry init`): it adds its own config files with performance tracing on and no scrubbing.
- Security log: refusals are one JSON line each, `{"kind":"security","event":…,"source":…}`, written with `console.warn`. Events: `sign-in-failed`, `captcha-refused`, `rate-limited`, `admin-refused`, `password-change-refused`. Read them in the hosting platform's logs; there are no alert rules. No variable.
- Admin second factor (`pre-deploy-security-hardening`; ADR 0025): the admin tools need a TOTP code from an authenticator app after sign-in. The admin enrols and enters codes on `/admin/verify`; regular users are offered nothing. No new variable.
  - Lost device, in the dashboard's SQL editor: `delete from auth.mfa_factors where user_id = (select id from auth.users where email = '<admin email>');` (check that it deleted one row), then end every session of the account, since one already open on the lost device may keep its `aal2`: `delete from auth.sessions where user_id = (select id from auth.users where email = '<admin email>');`. Sign in and enrol again at once. If someone else may know the password, change it first (the recovery path below); with email delivery off the admin signs in with Google, so secure the Google account instead.
  - With email delivery on, password recovery for an enrolled admin does not work: Supabase refuses a password change at `aal1` when a factor is verified. Delete the factor and the sessions as above, recover the password, sign in with the new one and enrol again at once.
  - Local stack: `[auth.mfa.totp]` is on in `supabase/config.toml` (restart the stack after changing it), and the seed gives the seeded admin a verified factor with the secret `JBSWY3DPEHPK3PXPJBSWY3DPEHPK3PXP`, public and local only. To check enrolment by hand, delete that user's row in `auth.mfa_factors`; `npx supabase db reset` brings it back.
- Google sign-in (`google-sign-in`; ADR 0019): Supabase Auth's Google provider, configured outside the app. The app reads no new variable: it starts the flow with `signInWithOAuth` (`redirectTo` = `getSiteUrl()` + `/auth/callback?from=sign-in|sign-up`, `GOOGLE_CALLBACK_PATH` and `GOOGLE_FLOW_PARAM` in the auth feature) and finishes it at the route `/auth/callback`.
  - Google Cloud (owner, manual): APIs & Services → OAuth consent screen with the site's name, then Credentials → Create credentials → OAuth client ID, type "Web application". Its **Authorized redirect URI** is the Supabase project's own callback, `https://<project-ref>.supabase.co/auth/v1/callback`, not the site's `/auth/callback`: Google returns to Supabase, and Supabase returns to the site. For the local stack add `http://127.0.0.1:54321/auth/v1/callback` to the same client or a second one.
  - Hosted Supabase: Authentication → Providers → Google, enabled, with that client's id and secret. Authentication → URL Configuration: the Site URL equals what `getSiteUrl()` returns (the Site address section below), and Redirect URLs contain exactly the two addresses the app sends, `<site>/auth/callback?from=sign-in` and `<site>/auth/callback?from=sign-up` (in Supabase's glob a `?` matches any one character, so each still matches itself). Never a `<site>/auth/callback**` pattern: `**` matches any characters, `/` included, so it would accept almost any return address on the site, and a code sent there could leak (Supabase recommends exact redirect URLs in production).
  - A `redirectTo` that matches no Redirect URL is **not an error**: Supabase silently sends the visitor to the Site URL root with `?code=`, so they land on `/` signed out with no notice. If a Google sign-in ends that way, check the Redirect URLs pattern first.
  - Rate limit: the code exchange at `/auth/callback` calls `/auth/v1/token` (PKCE grant) from the app server. It counts against Authentication → Rate Limits → "token refreshes" (`token_refresh` in `supabase/config.toml`), the same per-IP budget as password sign-ins and session refreshes, all from the server's one IP (ADR 0003). Starting the flow counts against nothing in the app's budget: the browser goes to `/auth/v1/authorize` itself.
  - Local stack: `[auth.external.google]` in `supabase/config.toml` reads `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` and `SUPABASE_AUTH_EXTERNAL_GOOGLE_SECRET` through `env(...)`. They belong to the Supabase CLI's environment (`supabase/.env`, git-ignored, or the shell that runs `npx supabase start`), never to the app's `.env*` files, and never in the repository. `supabase/.env.example` lists their names without values: copy it to `supabase/.env` and fill them in. Restart the stack (`npx supabase stop && npx supabase start`) after changing them.
- Password recovery (`password-recovery`; ADR 0021, ADR 0022), **only with email delivery on** (off in production): Supabase Auth sends the letter, the app reads no new variable. The app asks for it with `resetPasswordForEmail` (`requestRecoveryAction`), opens its link at `/auth/confirm?type=recovery` (`confirmRecovery`), and sets the password on `/reset-password` (`updatePasswordAction`).
  - Letter template: the local stack reads `[auth.email.template.recovery]` in `supabase/config.toml` (subject and `content_path = "./supabase/templates/recovery.html"`). The hosted project does not: paste the same subject and body into Authentication → Emails → "Reset password". The link must be exactly `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`: the app's own route, the token hash and no address. The Russian wording is a placeholder until the owner confirms it.
  - Link lifetime: `otp_expiry = 3600` (1 hour) in `[auth.email]`. The letter and the app's «sent» notice say «1 час», so change all three together, and set the same value on the hosted project (Authentication → Providers → Email, or the Auth settings that hold the email OTP expiry).
  - Pause between letters: `max_frequency` in `[auth.email]` is `1s` locally (so a manual run is not slowed) and `60s` by default on the hosted project. A second request for the same address inside that pause is refused with `over_email_send_rate_limit`; the app answers it as «sent» on purpose (design D3), so a reader sees no difference between a known and an unknown address. The refusal is logged by name only (`[auth] recovery letter refused: email send limit`).
  - Letter cap and sender: the hosted project's built-in sender reaches only the members of the Supabase organisation, at most 2 letters an hour, and is meant for testing. Before turning email on, set a custom SMTP sender (Authentication → Emails → SMTP Settings) and raise the email rate limit (Authentication → Rate Limits), or recovery letters stop arriving once the hour's cap is hit while the app still says «sent». The `[auth.email.smtp]` block in `supabase/config.toml` is commented out and stays local-only.
  - New-password limit: `consume_write_allowance('password_reset')`, 5 attempts per minute per account (`20261125150000_password_reset_limit.sql`, ADR 0007). It bounds the app's own path only.
  - A blocked or banned account: the letter is still sent, and its link opens no session (`verifyOtp` answers `user_banned`). Every other way in is closed too; the hosted checks are step 4 of the Deploy checklist item below.
- Telegram (the contact form's delivery): `TELEGRAM_BOT_TOKEN` and `TELEGRAM_CHAT_ID`. Server-only: never prefix them with `NEXT_PUBLIC_`. Only `src/shared/lib/telegram/` reads them (every module there starts with `import "server-only"`), and no log line, error, or action result holds either value or the request URL, which carries the token.
  - Token: in Telegram, message [@BotFather](https://t.me/BotFather), send `/newbot`, and copy the token it returns (`<bot id>:<secret>`).
  - Chat id: send any message to the new bot (or add it to the group that should receive requests), then open `https://api.telegram.org/bot<token>/getUpdates` and copy `result[].message.chat.id`. A private chat has a positive id; a group or channel has a negative one.
  - Validated lazily on each send: the token must be `<digits>:<letters, digits, _ or ->` and the chat id an integer. Unset or malformed → the app still builds and runs, but every contact form submit shows the failure alert, and the server logs `[contact] send failed` with reason `config` (never the value).
  - Deploy step: the contact form has no app-level rate limit (ADR 0007 point 5). It has a captcha (Bot protection above) and needs the per-IP rate rule of the Deploy checklist's Bot protection item.
  - Rotation: in @BotFather, `/revoke` the bot's token to get a new one (the old one stops working at once), then update `TELEGRAM_BOT_TOKEN` in `.env.local` and on the hosting platform.
- Resend (the admin's warning and action emails), **only with email delivery on** (not needed for the launch): `RESEND_API_KEY` and `EMAIL_FROM`. Server-only: never prefix them with `NEXT_PUBLIC_`. Only `src/shared/lib/email/` reads them (every module there starts with `import "server-only"`), and no log line, error, or result holds the key, a recipient address, or a message body. The key is a server secret for one outside service, not a database key: the "only the publishable key" rule for Supabase above still holds.
  - API key: in the Resend dashboard, API Keys → Create API Key with the "Sending access" permission, and copy the `re_…` value (shown once).
  - Sender: `EMAIL_FROM` is `name@your-domain.tld` or `Display Name <name@your-domain.tld>`, on a domain verified in Resend (Domains → Add Domain, then add the DNS records it lists and wait for "Verified"). Without a verified domain Resend refuses every send.
  - Validated lazily on each send: the key must start with `re_` and hold no whitespace, and the sender must be an address, with or without a display name. Unset or malformed → the app still builds and runs, but every email shows as not sent to the admin, and the server logs reason `config` naming the variable, never its value.
  - Rotation: in the Resend dashboard create a new key, update `RESEND_API_KEY` in `.env.local` and on the hosting platform, then delete the old key.
- Site address (`seo-metadata`): `SITE_URL`, optional. Server-only: never prefix it with `NEXT_PUBLIC_`. Only `getSiteUrl()` in `src/shared/lib/seo/site-url.ts` reads it. It is the origin every canonical link, `og:url`, share-image URL, `robots.txt` sitemap line and sitemap entry is built on.
  - Value: an absolute `http(s)` URL, for example `https://poetry-hub.example`. Any path, trailing slash, query or hash is dropped, so only the origin is used.
  - Fallbacks, in order: `SITE_URL`; then `https://` plus `VERCEL_PROJECT_PRODUCTION_URL` (a system variable Vercel sets, the project's production host without a scheme); then `http://localhost:3000`. A build, a test or a local run with nothing set works on the last one.
  - An unset or empty value is skipped without a message. A value that is not an absolute `http(s)` URL is skipped too and logged once per server process as `[seo] SITE_URL is not an absolute http(s) URL, using the next fallback`, naming the variable, never its value. It never fails a build or a request.
  - Set it only when the final address differs from Vercel's production URL (for example a custom domain): until then the Vercel fallback already gives the right address. Set it in the Vercel Production environment for both the build and the runtime: `robots.txt` and the fixed pages' `metadata` are built at build time, the rest at request time.
- Hosted config check (`pre-deploy-security-hardening`): `npm run check:hosted` compares the hosted Supabase project with the expected setup and exits non-zero naming each mismatch. Run it by hand, never in CI.
  - It checks: the applied migrations equal to `supabase/migrations/` (nothing missing or extra); the Before User Created hook `reject_banned_signup`; the Site URL and exactly the two Redirect URLs of the Google sign-in; captcha on with Turnstile; TOTP enrolment and verification; the password length, character sets and "secure password change"; the Email provider off, the Google provider on and sign-ups allowed; no `example.test` account.
  - Link the CLI first: `npx supabase link --project-ref <ref>`. It refuses to run when the linked project (`SUPABASE_PROJECT_ID`, else `supabase/.temp/project-ref`) differs from `SUPABASE_PROJECT_REF`. It then starts the CLI with `--remote=<ref>` and that ref set in its environment, so neither a missing target (CLI 3 would read the local stack) nor an env file in the repository can point the migration list elsewhere.
  - Set in your shell only, never in a `.env*` file or the hosting platform: `SUPABASE_ACCESS_TOKEN` (a personal access token from the dashboard's Account → Access Tokens; delete it after the run), `SUPABASE_PROJECT_REF`, `EXPECTED_SITE_URL` (the site's `https://` address). The CLI may also ask for the database password: set `SUPABASE_DB_PASSWORD` the same way.
  - It prints field names and expected values, never a value it read (the auth config holds secrets). Anything it cannot read fails the run. When the migration list fails, run `npx supabase migration list --remote=<ref>` yourself to see why.

- Static analysis (`pre-deploy-security-hardening`; [ADR 0027](decisions/0027-static-analysis-is-report-only.md)): SonarQube Cloud analyses the repository by its automatic analysis, free plan, project `EvgeniyKrishtopa_Poetry-Hub`. It needs no environment variable and no secret, and no workflow runs it.
  - It is report-only: its status shows on a pull request into `main` and is not a required check, so a finding never blocks a merge. Pull requests between other branches (a group branch into its parent) are not analysed on the free plan.
  - Its settings are in `.sonarcloud.properties`, read from `main` only: a change to the file takes effect once it is merged there. Sources are `src` and `scripts`; tests (every `tests/` folder and `*.test.*` file) are not counted as production code. Add a new top-level source folder to `sonar.sources` there.
  - Setup (done once, by the owner, 2026-12-02): sign in to SonarQube Cloud with GitHub, import the repository on the free plan, keep automatic analysis on (Administration → Analysis Method). Do not add a CI-based analysis or a `SONAR_TOKEN`.
  - The assistant reads these findings, Sentry's errors and Core Web Vitals through MCP servers declared in `.mcp.json` ([`docs/assistant-reports.md`](assistant-reports.md); [ADR 0032](decisions/0032-assistant-connected-services-are-read-only.md)). That connection uses a browser sign-in, so it still needs no environment variable and no secret, and it reads only.

## Deploy checklist

Manual steps before the app that needs them ships, in each environment. Kept here, not in the
git-ignored `PROGRESS.md`, so every clone sees them. The order of work for the first production deploy is in
`docs/pre-deploy-checklist.md`. Once the site is live, check the address itself (HTTPS header, cookies, sign-in):
[`docs/security-post-deploy.md`](security-post-deploy.md) §1.

- **Database on a first deploy**: on an empty hosted project one `npx supabase db push --remote=<ref>` (after
  `npx supabase link --project-ref <ref>`) applies every migration in `supabase/migrations/` in order, before the
  first build of the app. The "before the app" and "after the app" notes of the migration items below matter only
  when a later deploy ships onto a project that already runs an earlier app.
- **Title limit of 60** (`long-title-overflow`; `20261221120000_title_limit_60.sql`): the migration cuts every stored
  poem and collection title longer than 60 characters, and the cut tail is lost. For a hosted database that already
  holds poems: first `npx supabase db dump --remote=<ref> --data-only --schema public -f <file outside the repo>`,
  then `npx supabase db push --remote=<ref>` and deploy the app together (the earlier app still accepts 80, which the
  database then refuses). Once the titles are checked, delete the file. Keep `--schema public`: without it the dump
  also holds every user's sign-in records, refresh tokens and the admin's second-factor secret. An empty project
  needs nothing extra.
- **Variables on the hosting platform**: every app variable this file describes (never the Hosted config check's
  shell-only ones), in Vercel's Production environment, before the build. The `NEXT_PUBLIC_…` ones, `SITE_URL`
  and the Contentful space id, token and environment are read during the build, and a variable change takes
  effect only after a redeploy. The full list, with build or runtime for each, is section 5 of
  `docs/pre-deploy-checklist.md`.
- **Node.js version** (Vercel): `package.json` sets `engines.node` to `24.x`, the major of `.nvmrc` and CI, and
  Vercel builds with it instead of its own default (Node 26 as of 2026-12-15) or the project's Node.js Version setting
  (Settings → Build and Deployment). A test (`src/tests/hosting-config.test.ts`) fails when the two drift apart, so
  change `.nvmrc` and `engines.node` together. After the first build, look at that setting and at the Node version the
  build ran on.
- **Plans, regions and free-plan limits** (owner, 2026-12-18): Vercel Hobby with Function Region `fra1`, Supabase
  Free in `eu-central-1`. Vercel Functions take request bodies up to 4.5 MB, so the app accepts uploads up to 4 MB
  and its Server Action body limit is `4.5mb` (deploy-preparation). Supabase Free pauses a project after a week of
  low activity (the Keep-alive item below reads it four times a day) and keeps no backups.
- **Keep-alive** (`deploy-preparation`; against Supabase Free pausing): `.github/workflows/keep-alive.yml` reads one
  public poem id of the hosted project at 00:17, 06:17, 12:17 and 18:17 UTC and on manual dispatch: a request to the
  database, which is what Supabase's guide says keeps a project from pausing. By hand:
  `SUPABASE_URL=<address> SUPABASE_PUBLISHABLE_KEY=<key> npm run keep-alive`.
  - [ ] Once the hosted project exists, add two repository variables (repository Settings → Secrets and variables →
        Actions → Variables): `SUPABASE_URL`, the project's `https://<ref>.supabase.co`, and
        `SUPABASE_PUBLISHABLE_KEY`, the `sb_publishable_…` key (the same two values as `NEXT_PUBLIC_SUPABASE_URL` and
        `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`). Then run the workflow by hand (Actions → Keep-alive → Run workflow,
        which works only once the file is on `main`): its log must show `keep-alive: status 200`.
  - Variables, not secrets: the publishable key is public by design, and the workflow references no secret and runs
    with a read-only token. GitHub shows a step's variables in its public log, which exposes nothing the live site
    does not already send to every browser.
  - Reading the log: `status 200` (any 2xx whose content type is JSON) is a pass. A `::notice::` line saying it is
    not configured means neither variable is set: the run is green but read nothing, so it is not a pass once the
    project exists. A red run names its cause: `status <n>` (a redirect is not followed), `status <n> but the answer
    is not JSON` (the address answers, but it is not a Supabase project), `no answer within 30 s`,
    `network error (<type>[, <code>])` (`ENOTFOUND` means the address does not exist), `<NAME> is not set` (only one
    variable is set), `SUPABASE_URL is not a valid address` (it needs `https://`), or
    `SUPABASE_PUBLISHABLE_KEY is not a publishable key` (it must start with `sb_publishable_`; if a secret key was put
    there, GitHub has already shown it in that run's public log, so rotate it in Supabase). The script never prints
    the answer's body or the key.
  - GitHub turns off a scheduled workflow in a public repository after 60 days without repository activity: open
    Actions → Keep-alive and choose Enable workflow. It may also delay or drop a scheduled run at busy times (hence
    minute 17; the first two scheduled runs, on 2026-12-22 and 23, started about five hours late), so a day may bring
    three reads, not four. Supabase publishes no threshold: if it emails a pause
    warning anyway, raise the count (the `cron` line); a project that did pause is restored from its dashboard.
- **Launch without email** (`email-delivery-flag`; ADR 0036):
  - [ ] Leave `EMAIL_DELIVERY_ENABLED`, `RESEND_API_KEY` and `EMAIL_FROM` unset on the hosting platform. No domain,
        SMTP sender or letter template is needed.
  - [ ] In Supabase, Authentication → Providers: Email off, Google on; "Allow new users to sign up" on.
  - [ ] After the deploy, open `/login` and `/signup`: Google only, no email or password field.
  - [ ] After the deploy, call Supabase Auth directly, without a captcha token. Use an address that is not yours and
        not on `example.test`:

        ```sh
        read -r SUPABASE_URL          # the project's https://<ref>.supabase.co
        read -r PUBLISHABLE_KEY       # sb_publishable_…
        curl -i "$SUPABASE_URL/auth/v1/signup" -H "apikey: $PUBLISHABLE_KEY" -H "Content-Type: application/json" \
          -d '{"email":"launch-probe@example.com","password":"Launch-probe-2026!"}'
        curl -i "$SUPABASE_URL/auth/v1/token?grant_type=password" -H "apikey: $PUBLISHABLE_KEY" \
          -H "Content-Type: application/json" -d '{"email":"launch-probe@example.com","password":"Launch-probe-2026!"}'
        curl -i "$SUPABASE_URL/auth/v1/recover" -H "apikey: $PUBLISHABLE_KEY" -H "Content-Type: application/json" \
          -d '{"email":"launch-probe@example.com"}'
        ```

        Each call must be refused, and the body must say why: `captcha_failed` (or `email_provider_disabled`). Any
        other error (a mistyped key or address, a rate limit) proves nothing: fix it and run the call again. **An
        accepted call (a `2xx` answer) stops the launch**: delete
        any account it created and fix the hosted settings first. A refusal here proves the captcha only, which answers
        before the provider is looked at. That the Email provider is off shows in `npm run check:hosted`, or in
        `external.email: false` of the public `GET $SUPABASE_URL/auth/v1/settings` (with the same `apikey` header).
- **Blocked account, on the live site** (`admin-moderation`): after the deploy, with a throwaway Google account that
  has uploaded nothing.
  - [ ] Sign up with it, then copy the value of its `sb-<ref>-auth-token` cookie from the browser's developer tools
        (if it is split into `.0`, `.1`, …, join the parts in order). Block the account on `/admin`.
  - [ ] Signing in with Google again shows «Вход с этим адресом невозможен.».
  - [ ] A direct call with the token from before the block answers `403 user_banned`:

        ```sh
        read -r COOKIE                # the copied cookie value, starting with base64-
        TOKEN=$(node -e 'console.log(JSON.parse(Buffer.from(process.argv[1].slice(7), "base64url")).access_token)' "$COOKIE")
        curl -i -X PUT "$SUPABASE_URL/auth/v1/user" -H "apikey: $PUBLISHABLE_KEY" -H "Authorization: Bearer $TOKEN" \
          -H "Content-Type: application/json" -d '{"data":{}}'
        ```

        Note the project's JWT signing mode (Project Settings → JWT Keys): it decides which save-time check catches a
        held session.
  - [ ] The ban list and its hook: ban the account, delete its row (`delete from auth.users where email =
        '<test address>';`, the hash stays), then sign up with Google with the same address. In the developer tools'
        Network panel the `/auth/callback` request carries `signup not allowed`, not `user_banned`. A sign-up that
        succeeds means the hook is not registered.
- **A reader asks to delete the account** (no self-service; the privacy policy points to the contact form). By hand,
  after checking that the request comes from the account's owner:
  1. If the account has an author profile: delete each poem and collection from its public page as the admin, which
     also refreshes the public pages.
  2. In Supabase → Storage, delete the folder named after the author id (the id in `/authors/<id>`) in
     `author-photos` and in `poem-illustrations`. Supabase refuses to delete a user who still owns stored files.
  3. Authentication → Users → delete the user. The profile, poems and collections left go with it.
  4. What stays: the moderation log, the messages sent through the contact form, and for a banned address its hash.
     Check that `/authors/<id>` shows the not-found screen; a cached page may take a few minutes.
- **Poems migration** (`add-poem-creation`): `npx supabase db push --remote=<ref>` applies `20261028160000_poems.sql`
  (the `poems` table, `create_my_poem` / `can_create_poem`, the rewritten `author_profiles` public
  policy, the `poem-illustrations` bucket policies). Ship it before the app: without it every poem read
  shows the unavailable state and every create fails. Rollback: revert the app first, then the down migration
  in the file's header.
- **Delete migration** (`delete-poem`): `npx supabase db push --remote=<ref>` applies `20261029170000_delete_my_poem.sql`
  (`delete_my_poem`, the `poem_creations` log with its trigger and backfill, and `poem_create_status`
  counting creations instead of live poems). Ship it before the app: without it every delete fails
  with the dialog's error alert. Rollback: revert the app first, then the down migration in the
  file's header.
- **Update migration** (`edit-poem`): `npx supabase db push --remote=<ref>` applies `20261103130000_update_my_poem.sql`
  (`update_my_poem`, and the `poem_edit` scope in `write_rate_limits` and `consume_write_allowance`,
  10 saves per minute). Ship it before the app: without it every save on the edit page fails with
  the form's error alert. Rollback: revert the app first, then the down migration in the file's
  header.
- **Collections migration** (`add-poem-collections`): `npx supabase db push --remote=<ref>` applies
  `20261104180000_collections.sql` (the private `collections` table, the `collection_creations` log with
  its trigger, `create_my_collection` / `update_my_collection` / `delete_my_collection`, 50 collections
  per 30 days, and the `collection_edit` scope in `write_rate_limits` and `consume_write_allowance`,
  10 saves per minute). Ship it before the app: without it the collections section on `/account/poems`
  shows its error alert and every collection page and write fails. Rollback: revert the app first, then
  the down migration in the file's header.
- **Collection poems migration** (`add-poems-to-collections`): `npx supabase db push --remote=<ref>` applies
  `20261107140000_collection_poems.sql` (`poems.collection_id` with no client grant and its composite
  foreign key to `collections`, `my_collection_poem_choices` / `my_collected_poems` /
  `save_my_collection_poems`, and the `collection_poems_save` scope in `write_rate_limits` and
  `consume_write_allowance`, 10 saves per minute; ADR 0012). Ship it before the app: without it the
  collection pages and the collections section on `/account/poems` fail their reads. Existing poems
  start free. Rollback: revert the app first, then the down migration in the file's header (every
  membership is lost).
- **Public collections migration** (`public-collections`): `npx supabase db push --remote=<ref>` applies
  `20261110180000_public_collections.sql` (a select policy and an `anon` column grant that let anyone read
  a public author's non-empty collections, a select grant on `poems.collection_id`, and
  `delete_my_collection` returning `author_id`; ADR 0013). Apply it after the collection poems migration
  and before the app: without it the public collections reads return no rows and `collection_id` can't be
  selected, so the author page fails its poems read. Rollback: revert the app first, then the down
  migration in the file's header.
- **Work ordering migration** (`drag-and-drop-ordering`): `npx supabase db push --remote=<ref>` applies
  `20261111160000_work_ordering.sql` (`position` on `collections` and `poems` with a newest-first backfill and
  an insert trigger on each, the `move_my_poem` / `move_my_collection` functions, the changed
  `save_my_collection_poems` / `delete_my_collection` / `my_collected_poems`, and the `order_move` scope in
  `write_rate_limits` and `consume_write_allowance`, 30 moves per minute; ADR 0014). Apply it after the public
  collections migration and before the app: an older app keeps working against it (it reads the same rows, only
  without the order), but the board and every read that orders by `position` fail without it. Rollback: revert
  the app first, then the down migration in the file's header (every stored order is lost).
- **Admin moderation migrations** (`admin-moderation`; ADR 0015), in this order and before the app:
  1. `npx supabase db push --remote=<ref>` applies `20261113170000_admin_moderation.sql` (`admins`, `account_restrictions`,
     `banned_emails`, `moderation_log`, `is_admin()` and the restriction check in every writer and in the profile
     and Storage policies) and `20261113180000_admin_moderation_functions.sql` (the `admin_*` functions, the
     internal delete functions, the admin Storage policies and `reject_banned_signup`). The app before the
     migration calls missing functions. Rollback: revert the app first, then the down migrations in both file
     headers.
  2. Register the **Before User Created hook** in the Supabase dashboard (Authentication → Hooks): type Postgres
     function, schema `public`, function `reject_banned_signup`. The local stack reads it from
     `supabase/config.toml`; the hosted project does not. Without it a banned address can sign up again. The hook
     allows on any error, so a mistake weakens a ban and never blocks every sign-up.
  3. The owner signs up on the site first: without the account the statement below inserts no row. Then make the
     owner the admin, by SQL in the dashboard's SQL editor (nothing in the app grants it):
     `insert into public.admins (user_id) select id from auth.users where email = '<owner email>';`
     Check that the statement inserted one row. Then open `/admin` signed in as the owner.
  4. Run the hosted half of the Auth check (`docs/deferred.md`, `admin-moderation` 2.8): the `postgres` role can
     update `auth.users` and delete `auth.sessions`, and the hook's rejection reaches the app as status 403 with
     the message `signup not allowed`. With the Email provider off, try the hook as the Blocked account item below
     says.
- **Admin list migration** (`admin-moderation`, revision 2026-11-17; design D15): `npx supabase db push --remote=<ref>` applies
  `20261117150000_admin_list_hides_admins.sql` (`admin_list_users` leaves out admins and drops its `is_admin`
  column). On a project that has none of the admin migrations yet, push it with the other two, before the app. On a
  project already running the earlier app, deploy the app first and push this migration after it, never before: the
  earlier app's row schema requires `is_admin`, so its `/admin` list shows the unavailable state against the new
  function. Rollback: revert the app first, then the down migration in the file's header.
- **Violation review migration and Resend** (`admin-violations-feedback`; ADR 0016), in this order:
  1. `npx supabase db push --remote=<ref>` applies `20261117170000_violation_review.sql` (`violation_cases`, the guarded
     `admin_*_violation_case` and warning functions, and the extra `notice_email`, `ground` and `user_id` keys
     in the answers of block, ban and the two admin deletes). Push it **before the app**: an old app keeps
     working against it, but the new app's review list and notices call functions that do not exist without it.
     Apply it after the admin moderation migrations. Rollback: revert the app first, then the down migration in
     the file's header (every open case is lost).
  2. Owner's own work, outside the code: paste the About rules and the privacy policy from
     `docs/launch-texts.md` into Contentful.
  3. Only when email delivery is turned on, not for the launch: set `RESEND_API_KEY` and `EMAIL_FROM` (the Resend
     section above) after the sender-domain verification (until the domain shows "Verified" every send fails, the
     warning stays `waiting` and a block, ban or delete shows the "email not sent" notice), send one warning and one
     block notice to an address you control (`docs/deferred.md`, `admin-violations-feedback` 6.4), and replace the
     launch texts with ones that name the letters (`docs/about-rules-proposal.md`).
- **Home featured migration** (`home-page-sections`): `npx supabase db push --remote=<ref>` applies
  `20261121140000_home_featured.sql` (the `home_featured_poems` and `home_featured_authors` tables with no client
  grant, the guarded `admin_add_home_poem` / `admin_add_home_author` / `admin_move_home_entry` /
  `admin_remove_home_entry` / `admin_list_home_entries`, and `home_featured_ids()` for the public page). Apply it
  after the admin moderation migrations and **before the app**: without it the featured sections and the
  authors section stay hidden (the home page shows its other sections) and `/admin/home` shows its error alert.
  No new variable. Rollback: revert the app first, then the down migration in the file's header (the chosen lists
  are lost). After the first deploy, an admin picks the poems and authors on `/admin/home`; until then those two
  sections are not shown.
- **Replace home entry migration** (`collapsible-collections-and-polish`, design D9): after a backup
  (`npm run db:backup`), `npx supabase db push --remote=<ref>` applies `20270102160000_replace_home_entry.sql` (the
  guarded `admin_replace_home_entry`, which puts a new poem or author in the place of a chosen one). Apply it after the
  home featured migration and **before the app**: without it only the replacement fails, with the "could not save"
  text in its dialog. It adds one function and changes nothing that exists, so an older app keeps working against it.
  No new variable. Rollback: revert the app first, then the down migration in the file's header (no data is lost).
- **Illustration size migration** (`web-vitals-and-search-visibility`, design D3 and D7): `npx supabase db push --remote=<ref>`
  applies `20261212180000_poem_illustration_size.sql` (`illustration_width`, `illustration_height` and `updated_at`
  on `poems`, a check on the size pair, and `create_my_poem` / `update_my_poem` recreated with two optional size
  arguments). Apply it after the admin moderation migrations and **before the app**: the new app's poem reads select
  `updated_at` and the illustration size, so without the migration every poem read and the sitemap fail, and no poem
  can be created or saved. An older app keeps working against it (the new arguments default to null). No new
  variable. Rollback: revert the app first, then the down migration in the file's header.
- **Contentful `tag` content type** (`add-poem-creation`): in each Contentful environment, a content type
  with id `tag` and fields `name` and `slug` (both short text, required), plus one published entry per
  genre. Without it the add form shows the genres-unavailable alert and poem pages show no genre line.
- **About and privacy pages in Contentful** (`content-page`): in each Contentful environment, published `greeting`
  entries (`key`, `title`, `message`) with the keys `about_page` and `privacy_policy`. Without them `/about` and
  `/privacy` show the error screen. Ready Russian text for the About page's rules and the privacy policy is in
  `docs/launch-texts.md`.
- **Home page content from Contentful** (`home-contentful-content`): no migration.
  1. Set `CONTENTFUL_SPACE_ID` in the hosting platform's build environment as well as at runtime, with the same value.
  2. In each Contentful environment, publish one Home banner entry and the Greeting entries `about_project_home` and
     `call_to_action_signup` (see the Contentful notes at the top of this file). Until then `/` shows its static copy.
  3. In Contentful → Settings → Webhooks add Asset → Publish and Unpublish to the existing triggers.
  4. After the first deploy, look at `/` signed out, in both themes at 360, 768 and 1280 px: the hero text is
     centred and reads clearly over the photo (`docs/deferred.md`, `home-contentful-content` 3.2, while it is open).
- **Page metadata, `robots.txt` and the sitemap** (`seo-metadata`; ADR 0018): no migration.
  1. Before the deploy, check that `public/og-default.png` (the default share image, 1200×630) is in the
     repository. Every page without its own picture points at it, and a missing file shows a broken card.
  2. After the first deploy, read the real production address. If it differs from Vercel's production URL (for
     example a custom domain), set `SITE_URL` in the Vercel Production environment (build and runtime) and
     redeploy: `robots.txt` and the fixed pages read it at build time.
  3. Open the production `/robots.txt` and `/sitemap.xml` and check one poem page's `<head>` (title,
     description, canonical, `og:` and `twitter:` tags). While the site stays on its `*.vercel.app` address,
     `SITE_URL` is not set and the address comes from `VERCEL_PROJECT_PRODUCTION_URL`, so check that:
     - the `Sitemap:` line in `/robots.txt` names the same `*.vercel.app` host;
     - the sitemap's URLs and the poem page's `canonical` and `og:image` start with that host, not with
       `localhost`;
     - if any of them shows `localhost`, `VERCEL_PROJECT_PRODUCTION_URL` was not available to the build: set
       `SITE_URL` to `https://<project>.vercel.app` in the Vercel Production environment (build and runtime) and
       redeploy.
  4. Submit `<address>/sitemap.xml` in Google Search Console and in Yandex Webmaster (owner, manual; each service
     asks to verify the site first).
  5. Run the preview check with a real poem link in Telegram, VK and WhatsApp (`docs/deferred.md`,
     `seo-metadata` 6.5, while it is open). A messenger that shows the generic site card is a finding for
     `htmlLimitedBots` in `next.config.ts`.
- **Google sign-in** (`google-sign-in`; ADR 0019): no migration and no app variable.
  1. In Google Cloud, create the OAuth consent screen and a "Web application" OAuth client whose authorized redirect
     URI is `https://<project-ref>.supabase.co/auth/v1/callback` (the Google sign-in section above).
  2. In Supabase, Authentication → Providers → Google: enable it with that client's id and secret.
  3. In Supabase, Authentication → URL Configuration: the Site URL equals the site's address (`getSiteUrl()`), and
     Redirect URLs contain exactly `<site>/auth/callback?from=sign-in` and `<site>/auth/callback?from=sign-up`, not a
     `**` pattern. Without them the sign-in silently lands on `/` signed out.
  4. In Supabase, Authentication → Rate Limits: "token refreshes" counts every Google code exchange and session
     refresh from the server's IP; the Bot protection item has its value.
  5. After the deploy, sign in with Google from `/login` and sign up from `/signup` with a real account, and check
     that both land on `/` signed in.
- **Password recovery** (`password-recovery`; ADR 0021, ADR 0022): one migration and dashboard settings, no app variable.
  1. `npx supabase db push --remote=<ref>` applies `20261125150000_password_reset_limit.sql` (the `password_reset` scope, 5 per
     minute, in `write_rate_limits` and `consume_write_allowance`). Push it **before the app**: without it
     the new-password save fails closed with the generic failure notice. Rollback: revert the app first, then the
     down migration in the file's header.
  - **Steps 2 to 5 only when email delivery is turned on**, not for the launch. The migration of step 1 is applied
    either way, since the hosted check compares the migration lists.
  2. In Supabase, Authentication → Emails → "Reset password": the subject and body of
     `supabase/templates/recovery.html`, with the link `{{ .SiteURL }}/auth/confirm?token_hash={{ .TokenHash }}&type=recovery`
     (the Password recovery section above). The owner confirms the Russian wording first.
  3. Check the hosted `otp_expiry` is 3600 s, the pause between letters (`max_frequency`, 60 s by default) is
     what you want, and that a custom SMTP sender is set and the email rate limit raised (Authentication →
     Rate Limits): the app answers «sent» even when the hour's cap refuses the letter.
  4. A blocked account gets nothing out of its letter (design D8). Run both checks on the hosted project (the
     launch has its own check of a blocked account, the Blocked account item above):
     - The in-app run, task 6.4 of `password-recovery`: ask for a letter for a throwaway address, block that
       account on `/admin`, and follow the link in a private window (a browser still signed in is sent on to `/`): it lands on `/login?error=recovery-failed` with no form and no
       blocked wording; with a session opened before the block, `/reset-password` redirects to the same page, or ends on `/` while that session still reads as signed in;
       a save from a page opened before the block shows the link-expired or the generic failure notice, never
       a block wording, and the password stays unchanged. Unblock the account afterwards.
     - A direct call: with an access token from before the block, `PUT <project url>/auth/v1/user` must answer
       `403 user_banned`. Note the project's JWT signing mode (Project Settings → JWT Keys: a shared secret or
       asymmetric keys): it decides which save-time check catches a held session (design D8).
  5. After the deploy, run one real recovery on the production address: a wrong password, the offer, the letter,
     the link, a new password, then sign in with it.
- **Password policy** (`pre-deploy-security-hardening`; ADR 0028): hosted settings only, no migration. In
  Supabase, Authentication → Providers → Email (the local stack's values are in `supabase/config.toml`; set them,
  then leave the provider off for the launch):
  - [ ] Minimum password length 12.
  - [ ] Required characters: lowercase and uppercase letters, digits and symbols. The app checks the same sets.
  - [ ] "Secure password change" on (`secure_password_change`): a session older than 24 hours must
        reauthenticate to change the password.
  - [ ] "Require current password" on, if the dashboard offers it. It skips recovery sessions.
  - Leaked-password protection is not available on the Free plan; turn it on if the project moves to Pro.
- **Bot protection** (`pre-deploy-security-hardening`; ADR 0024), in this order:
  - [ ] In Cloudflare → Turnstile, create a widget for the site's host; note its site key and secret key.
  - [ ] On the hosting platform set `NEXT_PUBLIC_TURNSTILE_SITE_KEY` (build and runtime) and `TURNSTILE_SECRET_KEY`.
        Never the test keys.
  - [ ] In Supabase, Authentication → Attack Protection: captcha protection on, provider Turnstile, the same secret
        key. Turn it on together with the app that sends tokens: the earlier app sends none and every sign-in would
        fail.
  - [ ] After the deploy, check one contact message, one Google sign-up and one Google sign-in (with email delivery
        on, also one password sign-in, one sign-up and one recovery request).
  - [ ] Vercel Firewall rate rule, per IP, counting **Server Action POSTs only** (page requests are not counted):
        60 per minute on all paths. The Hobby plan allows one rate-limiting rule per project (Pro: 40), and the
        owner kept this one (2026-12-18): it also covers the contact form, which has no app-level limit. A second
        rule of 10 per minute on `/login` and `/signup` waits for a move to Pro or for email delivery.
  - [ ] Only after the captcha works, raise Supabase's Authentication → Rate Limits, per 5 minutes: token refreshes 1800. When email delivery is turned on, also sign-ups and sign-ins 300 and token verifications 300; the email
        limit is raised once, with the custom SMTP sender (Password recovery, step 3).
  - Rollback: turning Supabase's captcha protection off. The forms still send a token and still need the widget.
- **Admin second factor** (`pre-deploy-security-hardening`; ADR 0025), in this order:
  - [ ] `npx supabase db push --remote=<ref>` applies `20261128120000_admin_second_factor.sql` (`assert_admin()`,
        `may_moderate_author()` and the admin Storage policies need `aal2`; the `totp_verify` limit). Push it
        together with the app: without the app an admin has no way to reach `aal2`, so every admin tool is refused.
        Rollback: revert the app first, then the down migration in the file's header.
  - [ ] In Supabase, Authentication → Multi-Factor: app authenticator (TOTP) enabled for enrolment and
        verification (the hosted default).
  - [ ] Check that the push created the trigger `only_admins_get_a_factor` on `auth.mfa_factors` (SQL editor:
        `select tgname from pg_trigger where tgrelid = 'auth.mfa_factors'::regclass and not tgisinternal;`).
        Without it any account can enrol a factor and then block its own password recovery.
  - [ ] Right after the owner is added to `public.admins` (a factor is refused before that), sign in as the owner, open `/admin/verify` and enrol.
        Until a factor is verified, whoever holds the owner's password can enrol their own.
- **Safe image uploads** (`pre-deploy-security-hardening`; ADR 0026): one migration, no app variable. The app
  re-encodes images with `sharp`, which installs a prebuilt binary for the build platform.
  - [ ] `npx supabase db push --remote=<ref>` applies `20261128180000_upload_caps.sql` (a trigger that caps the objects of an
        author's folder: 3 photos, illustrations up to the poem count plus 2). It does not depend on the app.
        Rollback: the down migration in the file's header.
  - [ ] Check that the push created the trigger `cap_author_folder_objects` on `storage.objects` (SQL editor:
        `select tgname from pg_trigger where tgrelid = 'storage.objects'::regclass and not tgisinternal;`).
        Without it a folder has no bound.
  - [ ] The same push creates the policy `image buckets take the plain upload only` on `storage.objects` (SQL
        editor: `select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects';`).
  - [ ] In Supabase, Storage settings: turn the S3 protocol connection off, and create no S3 access keys. Its
        unfinished multipart uploads hold space the cap does not count.
  - [ ] After the deploy, upload one author photo and one poem illustration and check both show.
  - An author whose uploads always fail may hold leftover files (a removal that failed twice): delete the files
    no profile or poem uses in Storage.
- **Error tracker** (`pre-deploy-security-hardening`; ADR 0029):
  - [ ] In Sentry, use a project with the Next.js platform. In its settings, Security & Privacy: switch on
        "Prevent Storing of IP Addresses". The app cannot strip what Sentry adds on receipt.
  - [ ] On the hosting platform set `NEXT_PUBLIC_SENTRY_DSN` (build and runtime).
  - [ ] In Sentry, check that spike protection is on: a long outage sends many events, and it keeps them from
        spending the whole monthly quota (ADR 0030).
  - [ ] Update the privacy policy page in Contentful (owner): name Sentry (error reports) and Cloudflare Turnstile
        (bot check), and say that data is processed abroad.
  - [ ] After the deploy, check that the Issues list receives errors and that an event shows no email or IP
        address, cookie or query string; the error message arrives with such values masked. No alert rules are set up.
  - Rollback: remove `NEXT_PUBLIC_SENTRY_DSN` and redeploy.
- **Web Analytics** (`add-web-analytics`; ADR 0035): no variable and no migration.
  - [ ] In the Vercel project, open Analytics and press Enable. Collection starts with the next deployment.
  - [ ] Rewrite the cookie section of the privacy policy page in Contentful (owner; the `privacy_policy` entry):
        only necessary cookies are set (sign-in, protection of the forms), there is no cookie panel, and visits are
        counted by Vercel Web Analytics without cookies.
  - [ ] After the deploy, open the site as a guest and check: the report request goes to
        `/_vercel/insights/view`; visits and countries appear in the dashboard; addresses carry no query; no
        analytics cookie or storage entry appears; one view per page opened.
  - [ ] Then sign in as the admin and check that no further report request is sent.
  - Rollback: disable Web Analytics in Vercel, or revert the change.
- **Assistant connection** (`assistant-mcp-reports`, `docs/deferred.md` 4.2): before the first deploy, by the
  owner's choice (2026-12-02). It checks the assistant's tooling, not the site, so it does not block the deploy.
  - [ ] Check that SonarQube's read-only header is honoured: in `.mcp.json` temporarily remove the `SONARQUBE_READ_ONLY`
        and `SONARQUBE_TOOLSETS` headers, sign in to `sonarqube` again with `/mcp`, and compare the tool list with the
        11 read tools allowed for `sonarqube` in `.claude/settings.json`. A write tool in the list means the header is not honoured.
        Restore the headers afterwards, then record the outcome in `docs/deferred.md` 4.2 and replace "not confirmed"
        in ADR 0032 and `docs/assistant-reports.md`.
- **Hosted config check** (`pre-deploy-security-hardening`): mandatory **right before every deploy**, after the
  items above that are done before it.
  - [ ] `npm run check:hosted` exits zero (the Hosted config check section above has the variables). On the first
        deploy the captcha is switched on together with the app (Bot protection), so the run before it may report
        only the captcha; run the check once more after the captcha is on.
  - What no API covers, by hand in the dashboards:
  - [ ] Supabase → Storage: `author-photos` and `poem-illustrations` are public, with a 5 MiB file size limit and the
        MIME types `image/png` and `image/jpeg` only. The migrations create both buckets with these settings, but
        never change a bucket that already exists.
  - [ ] Supabase → Project Settings → JWT Keys: the project signs with asymmetric keys.
  - [ ] Vercel → Firewall: the rate rule of the Bot protection item exists and is enabled.
- Also before a first deploy: the Supabase dashboard setup above. Right after the first deploy, once the site's
  address answers: the Contentful webhook above (it posts to `https://<deployed-host>/api/revalidate`).
