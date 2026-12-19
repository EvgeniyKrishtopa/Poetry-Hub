# Deploy checklist review (2026-12-15)

A review of every pre-deploy step in the Deploy checklist of `docs/environment.md`: is it still relevant, is it
correct, and what is missing.

**Status:** the proposed edits at the end were applied on 2026-12-15, together with a review of `README.md` and
the rest of `docs/` against the project (branch `chore/docs-review-against-project`). The owner
decisions are recorded under "Owner decisions still open" in `docs/pre-deploy-checklist.md`. This file stays as the
record of the review; the line numbers below refer to the version before the edits.

**Since 2026-12-19** the launch has Google sign-in only and no email (ADR 0036): what this review says about SMTP,
the letters and the "Confirm sign up" decision applies only when email delivery is turned on.

The reviewed version is the one on branch `chore/deploy-checklist-illustration-size` (PR #379, commit `42b9761c`);
the line numbers below refer to it. Each item was checked against the 19 migrations in `supabase/migrations/`,
`supabase/config.toml`, the hosted config check (`scripts/hosted-config/`), the code in `src/`, `docs/deferred.md`,
`docs/pre-deploy-checklist.md` and the Vercel documentation (Sources at the end).

## Summary

The checklist is mostly current, but it holds one duplicate item, four contradictions, two items that are no longer
needed and five gaps. Three findings matter most:

| Finding | Effect | Proposed action |
| --- | --- | --- |
| The **Illustration size migration** item exists twice: lines 180 and 327 (PR #379 adds the second copy) | The two texts differ, and each is only half right | Keep one item. Without the migration every poem read fails (`POEM_COLUMNS` already selects `updated_at` and the illustration size), the sitemap read fails, and no poem can be created or saved |
| Vercel's Hobby plan allows **one** rate-limiting rule per project | The checklist asks for two Firewall rules (10 per minute on `/login` and `/signup`, 60 per minute on all paths); the second cannot be created on Hobby | Owner decision: the Pro plan, or one rule (and which one) |
| The Node.js version on Vercel is not set anywhere | A new Vercel project builds on Node 26 by default, while `.nvmrc` and CI use 24. `package.json` has no `engines`, and Vercel's docs name only the project setting and `engines.node` | Add a step: Settings → Build and Deployment → Node.js Version 24.x (or add `engines.node` to `package.json` as a separate change) |

## Contradictions to fix

| # | Where | What is wrong | Fix |
| --- | --- | --- | --- |
| 1 | Line 24 (Supabase dashboard setup, step 1) | Says to add both `http://localhost:3000` and the deployed URL to Redirect URLs. The Google sign-in item (line 226) and `npm run check:hosted` require exactly the two production addresses, so an extra localhost entry fails the check | On the hosted project: the production Site URL and only the two `/auth/callback?from=…` addresses. Localhost belongs to the local stack (`supabase/config.toml`) |
| 2 | Line 274 (Bot protection) vs line 240 (Password recovery, step 3) | One says "leave the email limits as they are", the other says "raise the email rate limit" | The email limit is raised once, together with the custom SMTP sender (Password recovery, step 3), not in the captcha step |
| 3 | Line 342 (last line) | Puts the Contentful webhook "before a first deploy". The webhook needs the site's address, so it can only be set right after the deploy. Its per-IP rate rules repeat the Bot protection item | Move the webhook to "right after the first deploy" (as `docs/pre-deploy-checklist.md` section 6 already does); drop the repeated rate rules |
| 4 | Line 334 (Hosted config check) | Called "the last step, after the items above", but some items above are done after the deploy, and the captcha is switched on together with the deploy. On a first deploy the check is expected to report the captcha | Run it before the deploy, and once more after the captcha is on (as `docs/pre-deploy-checklist.md` section 6 already says) |

## Items no longer needed or repeated

| Where | Why | Proposed action |
| --- | --- | --- |
| Line 186, the `poem-illustrations` bucket item | Both buckets are created by the migrations themselves (`20261015160958_author_profiles.sql`, `20261028160000_poems.sql`) with the right settings: public, 5 MiB, `image/png` and `image/jpeg`. A manual comparison of both buckets is already in the Hosted config check (line 338) | Remove the item |
| Line 321, Assistant connection (`docs/deferred.md` 4.2) | Not about shipping the site: it checks the assistant's SonarQube connection in `.mcp.json`, and the site works without it. The owner moved it here on purpose (2026-12-02) | Keep it, marked "does not block the deploy" |

## Gaps

| # | What is missing | Why it matters |
| --- | --- | --- |
| 1 | One item saying that the first deploy is **one** `npx supabase db push` | On an empty project one push applies all 19 migrations in order. The "before / after the app" notes of each item apply only to a later deploy onto a running project. Three early migrations (`author_profiles`, `write_rate_limits`, `drop_about_align`) have no item at all; the general item covers them |
| 2 | One item for the hosting variables | Never named in the checklist: `NEXT_PUBLIC_SUPABASE_URL` (also read at build time, or author photos and illustrations do not render), `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `CONTENTFUL_ACCESS_TOKEN`, `CONTENTFUL_REVALIDATE_SECRET`, `TELEGRAM_BOT_TOKEN`, `TELEGRAM_CHAT_ID`. The full table is in `docs/pre-deploy-checklist.md` section 5; the item can point to it |
| 3 | The Contentful entries `about_page` and `privacy_policy` | Without them `/about` and `/privacy` show the error screen. `docs/pre-deploy-checklist.md` section 2 has them; the Deploy checklist does not |
| 4 | The Node.js version step | See the Summary |
| 5 | In Admin moderation, step 3: the owner signs up first | Without the account the `insert into public.admins` adds zero rows. One sentence is enough |

## Items that stay as they are

- The migration items: poems, delete, update, collections, collection poems, public collections, work ordering, admin
  moderation, admin list, violation review, home featured.
- The `tag` content type and the home page content from Contentful.
- Page metadata, `robots.txt` and the sitemap.
- Google sign-in (apart from contradiction 1).
- Password recovery and Password policy.
- Bot protection (apart from the Hobby limit and contradiction 2).
- Admin second factor and Safe image uploads.
- Error tracker. "Prevent Storing of IP Addresses" is already on (owner, 2026-11-30).
- Cookie consent.

## Owner decisions

- [ ] Vercel plan: Pro (both Firewall rules) or Hobby (one rule; choose which).
- [ ] The "Confirm sign up" letter: unlike the recovery letter, the repository has no template for it, so the hosted
      project sends Supabase's default English text on a Russian site. No decision about it was found.
- [ ] Assistant connection: keep it in the Deploy checklist as a non-blocking item, or move it elsewhere.

`docs/pre-deploy-checklist.md` (the order of work for the first deploy) was last updated on 2026-12-04, and it says
that `docs/environment.md` wins where the two disagree. It needs the same corrections, plus:

- the Node.js version step and the Hobby rule limit;
- the Assistant connection item;
- the owner's "before deploy" checks recorded in `PROGRESS.md`: the logo in Firefox dark mode and the tab icon
  (`docs/deferred.md`, `vintage-design-upgrade` 6.1); the captcha, theme button and cookie panel on a real phone;
  a landscape illustration at 412 px.

## Proposed edits

1. `docs/environment.md`, Deploy checklist:
    1. Merge the two Illustration size migration items into one (the text from the Summary).
    2. Add a first item "Database on the first deploy: one `npx supabase db push`".
    3. Add an item for the hosting variables that points to `docs/pre-deploy-checklist.md` section 5.
    4. Add the Node.js version step and the Hobby rule limit to the Bot protection item.
    5. Add the `about_page` and `privacy_policy` entries.
    6. Fix contradictions 1 to 4 and add the sign-up sentence to Admin moderation step 3.
    7. Remove the `poem-illustrations` bucket item; mark Assistant connection as non-blocking.
2. `docs/pre-deploy-checklist.md`: the same corrections and the additions listed under Owner decisions; update its
   "updated" line.

Where to make them: PR #379 (`chore/deploy-checklist-illustration-size` into
`feature/web-vitals-and-search-visibility`) adds the duplicate. Putting these edits on the same branch turns it into
one "deploy checklist review" pull request and removes the duplicate without a second, conflicting PR.

## Sources

- [Vercel: supported Node.js versions](https://vercel.com/docs/functions/runtimes/node-js/node-js-versions): default
  version of a new project, project setting, `engines.node` override.
- [Vercel WAF: rate limiting limits](https://vercel.com/docs/vercel-firewall/vercel-waf/rate-limiting): one rate
  limiting rule per project on Hobby, 40 on Pro.
