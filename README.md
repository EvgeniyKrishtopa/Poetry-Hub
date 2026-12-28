# Poetry Hub

Web app for discovering, reading, and collecting poems.

## Current state

A Russian-language site where readers become authors, publish poems, group them into collections, and are read
by anyone. The full catalogue of built behaviour and its rules is in
[`docs/business-features.md`](docs/business-features.md). In short:

- **Accounts** — Google sign-in (Supabase OAuth), sign-out and a reader account page; email and password sign-up with email confirmation and password recovery by email link are behind `EMAIL_DELIVERY_ENABLED`, off in production ([ADR 0036](docs/decisions/0036-the-site-launches-without-email.md)). Credentials go through Server Actions built with `next-safe-action` and validated with Zod. See [ADR 0003](docs/decisions/0003-supabase-auth-and-content-split.md) and [ADR 0004](docs/decisions/0004-server-side-header-session.md).
- **Author profiles** — a profile (first name, last name, about in Markdown, photo) is public once both names are set. Public directory at `/authors` and a page per author.
- **Poems** — authors create, edit and delete poems with a genre (from Contentful), Markdown text and an optional illustration, with per-user write limits enforced in Postgres. The poem page names its author under the title, and the illustration's stored size holds its place before it loads.
- **Collections** — authors group their own poems into collections; a collection is public once its author is public and it holds a poem. A poem belongs to at most one collection.
- **Drag-and-drop ordering** — authors reorder poems and collections and move poems between collections and the free poems, with keyboard and touch support; public pages show the author's order.
- **Home page** — hero, featured poems and authors (chosen by the admin), about, latest publications and a closing invitation. Texts come from Contentful with static fallbacks; each section fails independently.
- **Admin and moderation** — `/admin` (admins only): user list, block, ban, revoke sessions, delete any poem or collection, a violation review list with a 24-hour warning period, an audit log, and home page curation at `/admin/home`. Moderation emails go through Resend; with email delivery off there is no warning step and no letter.
- **Contact form** — a dialog opened from the footer, delivered to a Telegram chat, with a honeypot field.
- **Editorial pages** — `/about` and `/privacy` from Contentful; `POST /api/revalidate` is the Contentful publish webhook that expires cached content immediately (shared secret, fails closed when unset).
- **Navigation** — header (a menu button on narrow screens), breadcrumbs on every page but home, footer, and branded not-found, error and loading screens.
- **Themes** — light and dark. The site follows the device setting until the reader presses the header's theme button; the choice is kept in the browser and applied before the first paint ([ADR 0034](docs/decisions/0034-theme-is-an-attribute-set-before-paint.md)).
- **Analytics** — page views of guests and signed-in readers, counted by Vercel Web Analytics without cookies, with no query or fragment in the address; the signed-in admin is not counted. Only necessary cookies are set, so there is no consent panel ([ADR 0035](docs/decisions/0035-page-views-are-counted-without-cookies-or-consent.md)).
- **SEO** — per-page titles, descriptions, canonical URLs, Open Graph and Twitter cards, JSON-LD structured data (site, author, poem, collection and breadcrumb trail), `robots.txt` and `sitemap.xml` (poem entries carry their last change date). Signed-in and auth pages are `noindex`.
- **Security** — `src/proxy.ts` refreshes the Supabase session, redirects guests away from account routes and signed-in readers away from `/login` and `/signup`, then adds a baseline Content-Security-Policy, `nosniff`, `Referrer-Policy`, `X-Frame-Options: DENY` and a restrictive `Permissions-Policy`. Session cookies are HttpOnly. Cloudflare Turnstile guards sign-in, sign-up, the recovery request and the contact form. Passwords need 12 characters with mixed kinds, and a password changes only from a recovery link. The admin tools need a TOTP second factor. Uploaded images are re-encoded and capped per author. Row-level security on every table; admin power lives in guarded SQL functions, and the app never uses a service-role key.
- **Observability** — refusals (failed sign-in, captcha, rate limit, refused admin call or password change) are one JSON log line each, holding no reader data. Unexpected server and browser errors go to Sentry, scrubbed of cookies, headers and query strings, with personal data masked in the error message ([ADR 0029](docs/decisions/0029-error-tracker-sends-scrubbed-errors-only.md)). Unexpected failures the server answers itself, such as a database or content outage, are sent too ([ADR 0030](docs/decisions/0030-handled-server-and-browser-failures-reach-the-error-tracker.md)).
- **Rendering** — Cache Components: public pages are cached or partially prerendered and session-free; account, admin and reset-password pages render per request. A link prefetches one shared shell per route (partial prefetching), not every target page.

In production since 2026-12-28 at <https://poetry-hub-oglk.vercel.app>, on Vercel Hobby (region `fra1`) and Supabase Free (`eu-central-1`). The order of work of the first deploy and the checks still open are in [`docs/pre-deploy-checklist.md`](docs/pre-deploy-checklist.md). Not yet built: `/admin` numbered pagination.

## Stack

- **Next.js 16** (App Router, Turbopack) + **React 19** + **TypeScript** (strict)
- **TanStack Query v5** for server state, **Zustand v5** for client UI state
- **Tailwind CSS v4** for layout and basic styling, **CSS Modules** for custom element styles
- **Contentful** (Content Delivery API) for editorial content, **Zod** for validating it
- **Supabase** (`@supabase/ssr`, `@supabase/supabase-js`) for auth, author profiles, poems, collections and moderation data (Postgres with RLS, Storage for photos and illustrations); **next-safe-action** for validated Server Actions; **react-markdown** for safe Markdown; **@dnd-kit** for drag and drop; **lucide-react** for icons
- **Resend** for moderation emails and the **Telegram Bot API** for the contact form (both plain HTTP calls, no SDK)
- **Cloudflare Turnstile** for bot protection, **sharp** for re-encoding uploads, **Sentry** (`@sentry/nextjs`) for error reports, **Vercel Web Analytics** (`@vercel/analytics`) for page views
- **Vitest** + Testing Library for unit/component tests, **pgTAP** (`supabase/tests/`) for database rules, **Playwright** for recorded browser scenarios

## Getting started

Requires Node 24 (pinned in `.nvmrc`) and npm.

```bash
nvm use
npm install
cp .env.example .env.local   # then fill in the values
npm run dev                  # http://localhost:3000
```

### Environment variables

| Variable | Required | Purpose |
| --- | --- | --- |
| `CONTENTFUL_SPACE_ID` | yes | Contentful space |
| `CONTENTFUL_ACCESS_TOKEN` | yes | Content Delivery API token |
| `CONTENTFUL_ENVIRONMENT` | no | Contentful environment, defaults to `master` |
| `CONTENTFUL_REVALIDATE_SECRET` | for the webhook | Shared secret for `POST /api/revalidate` (generate with `openssl rand -hex 32`) |
| `NEXT_PUBLIC_SUPABASE_URL` | for auth and author photos | Project URL, exactly `https://<project-ref>.supabase.co` (plain `http://` only for `localhost`/`127.0.0.1`) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | for auth | The `sb_publishable_…` key. Never a secret or service-role key |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID` | for the contact form | Bot and chat that receive contact messages |
| `EMAIL_DELIVERY_ENABLED` | no | Exactly `true` turns on password sign-in and all email; unset in production, set it locally to use the seeded accounts |
| `RESEND_API_KEY`, `EMAIL_FROM` | for moderation emails, with email delivery on | Resend key and sender address |
| `SITE_URL` | no | Public address for canonical URLs and the sitemap; defaults to Vercel's production URL |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | for sign-in, sign-up, recovery and contact | Turnstile widget site key |
| `TURNSTILE_SECRET_KEY` | for the contact form | Turnstile secret key, server-only |
| `NEXT_PUBLIC_SENTRY_DSN` | no | Sentry project address; unset means error reporting is off |

For local development use Cloudflare's published Turnstile test keys (see [`docs/environment.md`](docs/environment.md)). Which variables a production build reads is listed in [`docs/pre-deploy-checklist.md`](docs/pre-deploy-checklist.md).

The Contentful, Telegram and Resend variables and `TURNSTILE_SECRET_KEY` are server-only — never prefix them with `NEXT_PUBLIC_`. The two Supabase values are public by design (the publishable key is meant to be exposed). Without Contentful credentials the home page still renders its static fallbacks; without valid Supabase values the header shows "Sign in" and the auth forms report that sign-in is unavailable. Webhook setup, secret rotation, the Supabase dashboard setup (email templates, URL configuration, rate limits, the Google provider, the Before User Created hook), the Contentful content model, and the Deploy checklist are described in [`docs/environment.md`](docs/environment.md).

### Local database

Schema lives in `supabase/migrations/`. A local stack needs Docker:

```bash
npx supabase start      # local Postgres, Auth and Storage
npx supabase db reset   # apply migrations and supabase/seed.sql (six test accounts: public authors author1@example.test … author5@example.test, and draft-author@example.test, the admin, with no public profile)
npx supabase test db    # run the pgTAP tests in supabase/tests/
```

## Scripts

```bash
npm run dev            # dev server
npm run build          # production build
npm run start          # serve the production build
npm run lint           # ESLint; fails on any warning
npm run typecheck      # route type generation + tsc --noEmit
npm test               # Vitest in watch mode
npm run test:coverage  # single run with coverage (80% statements/lines/functions)
npm run knip           # unused files, exports, dependencies
npm run deps:audit     # npm audit, fails on high/critical advisories not in scripts/audit-allowlist.json
npm run deps:outdated  # fails on any available upgrade (held majors in .ncurc.cjs)
npm run check:hosted   # compares the hosted Supabase project with the expected setup, by hand before a deploy
npm run keep-alive     # one read against the hosted database, so Supabase Free does not pause it; runs four times a day in GitHub Actions
npx playwright test    # replay recorded browser scenarios in tests/web-qa-scenarios
```

### Backups

Supabase Free keeps no backups, so they are made by hand, on macOS with Docker running and the Supabase CLI linked to the project. They stay on an encrypted disk image, `~/Documents/PoetryHubBackups.sparsebundle`; the commands ask for its password.

```bash
npm run db:backup               # copy the hosted database and pictures into a new dated folder
npm run db:list                 # show the backups
npm run db:restore <name>       # replace the local data with a backup (made-up email addresses, no sessions)
npm run db:pull                 # make a backup and restore it locally
npm run db:restore-site <name>  # replace the data of the REAL site with a backup
```

`db:restore-site` asks for the project's ref and the database password and makes a fresh backup first; restoring that one undoes it. Everything written since the chosen backup is lost, and everybody signs in again. Redeploy in Vercel afterwards.

Before finishing a change, run:

```bash
npm run typecheck && npm run lint && npm run test:coverage && npm run build && npm run knip
```

## Project structure

Feature-first layout (full details in [`docs/architecture.md`](docs/architecture.md)):

```
src/
  app/                routing only: layouts, pages, route states, API routes
    (public)/         public routes: home, /about, /privacy, /authors/**, /login, /signup, /reset-password
    (authorized)/     signed-in routes: /account/**, /admin/**
    @breadcrumbs/     parallel slot with the breadcrumb trail for every page
    api/revalidate/   Contentful publish webhook
    auth/             confirm (email links) and callback (Google)
    robots.ts  sitemap.ts
  features/           business features, each imported only through its index.ts
    auth/  authors/  poems/  collections/            identity, profiles, public poems and collections
    poem-management/  collection-management/         owner-side create, edit, delete
    work-ordering/                                   drag-and-drop order
    admin/                                           moderation, review list, home curation
    home/  content-page/  contact/                   home sections, about and privacy, contact form
    site-header/  breadcrumbs/  site-footer/  seo/   navigation and crawler discovery
    theme/  analytics/                               colour theme, page-view counter
  shared/             feature-agnostic code; never imports from features/ or app/
  proxy.ts            session refresh, account-route and guest-only-page redirects, security headers
supabase/             migrations, seed.sql, pgTAP tests, email templates
scripts/              plain Node scripts behind the npm commands: backups, hosted check, audit, keep-alive
openspec/             capability specs (specs/) and changes (changes/)
tests/web-qa-scenarios/   recorded Playwright scenarios
```

Tests live in a `tests/` folder at each feature or module root, not next to source.

## Quality gates

- **Git hooks (Husky)** — pre-commit runs typecheck, lint, and lint-staged; pre-push runs the coverage test run and `deps:audit`.
- **CI** (`.github/workflows/ci.yml`) — runs typecheck, lint, test:coverage, build, knip, and deps:audit as separate status checks on every PR. A ruleset on `main` blocks merging until all six pass and rejects direct pushes.
- **Dependency freshness** (`.github/workflows/deps-outdated.yml`) — `deps:outdated` runs weekly and on manual dispatch. It checks for available upgrades only; vulnerabilities are checked by `deps:audit` on every PR and push.
- **Audit exceptions** — `scripts/audit-allowlist.json` lists advisories with no available fix, each with a reason and an expiry date; an expired entry fails the audit again.
- **Static analysis** — SonarQube Cloud analyses `main` and pull requests into `main` (automatic analysis, settings in `.sonarcloud.properties`). It reports only and is not a required check ([ADR 0027](docs/decisions/0027-static-analysis-is-report-only.md)).
- **Hosted configuration check** — `npm run check:hosted` compares the hosted Supabase project with the expected setup; run by hand right before a deploy, never in CI ([`docs/environment.md`](docs/environment.md)).

## Development workflow

Changes are spec-driven with [OpenSpec](https://github.com/Fission-AI/OpenSpec): each change gets a proposal, design, specs, and tasks under `openspec/changes/`, goes through automated review gates, and is archived into `openspec/specs/` once merged. There is one capability spec per area under `openspec/specs/` (for example `auth`, `author-profiles`, `poem-management`, `collection-management`, `work-ordering`, `admin-moderation`, `home-sections`, `page-metadata`); [`docs/business-features.md`](docs/business-features.md) maps them to product behaviour.

`PROGRESS.md` tracks the change in progress and next steps; `docs/deferred.md` tracks blocked or deferred work.

## Documentation

| Doc | Covers |
| --- | --- |
| [`docs/business-features.md`](docs/business-features.md) | every built product feature and its business rules |
| [`docs/architecture.md`](docs/architecture.md) | folder layout, naming, feature boundaries |
| [`docs/state-management.md`](docs/state-management.md) | data fetching, stores, DAL, server → client data flow |
| [`docs/code-style.md`](docs/code-style.md) | component, helper, type and comment conventions |
| [`docs/styling.md`](docs/styling.md) | Tailwind vs CSS Modules |
| [`docs/design-system.md`](docs/design-system.md) | design tokens, primitives and states |
| [`docs/testing.md`](docs/testing.md) | test layout and coverage |
| [`docs/environment.md`](docs/environment.md) | environment variables, the Contentful webhook, the Supabase dashboard setup and the Deploy checklist |
| [`docs/pre-deploy-checklist.md`](docs/pre-deploy-checklist.md) | the order of work before, during and after the first deploy |
| [`docs/deploy-checklist-review.md`](docs/deploy-checklist-review.md) | the record of the 2026-12-15 review of the Deploy checklist |
| [`docs/launch-texts.md`](docs/launch-texts.md) | the About rules and the privacy policy pasted into Contentful for the launch |
| [`docs/security-post-deploy.md`](docs/security-post-deploy.md) | security checks and follow-ups after the deploy |
| [`docs/assistant-reports.md`](docs/assistant-reports.md) | SonarQube, Sentry and Core Web Vitals reports read by the assistant |
| [`docs/claude-design.md`](docs/claude-design.md) | mockups from Claude Design for changes with user-facing screens |
| [`docs/about-rules-proposal.md`](docs/about-rules-proposal.md) | the About rules wording for the day email delivery is turned on (not for the launch) |
| [`docs/deferred.md`](docs/deferred.md) | work left blocked, skipped or obsolete by a change |
| [`docs/decisions/`](docs/decisions) | architecture decision records |
| [`.claude/docs/`](.claude/docs) | git conventions and review gates for the AI-assisted workflow |
