# 0037. Only `main` deploys, in Frankfurt

## Status

Accepted (owner, 2026-12-18; confirmed in `deploy-preparation`, 2026-12-22). Amends ADR 0017, which says the app is
deployed on Vercel with preview deployments.

## Context

ADR 0017 chose Vercel and counted a preview deployment per pull request among its benefits. The repository had no
`vercel.json`, so on the host's defaults:

- the functions would run in `iad1` (Washington), far from the Supabase project in `eu-central-1` (Frankfurt), so
  their calls to the database would cross the Atlantic;
- every branch push would build a preview deployment, which the free plan has no use for and which the Supabase
  Redirect URLs list does not allow anyway: `npm run check:hosted` already demands exactly the two production
  Redirect URLs.

The first deploy runs on Vercel Hobby, which allows one function region (owner, 2026-12-18).

## Decision

1. `vercel.json` sets `regions` to `["fra1"]`, the region of the Supabase project.
2. `vercel.json` sets `git.deploymentEnabled` to `{ "main": true, "**": false }`. Vercel deploys a branch when at least
   one rule that matches it is `true`, so `main` deploys and no other branch of this repository does, a pull
   request's branch included. The catch-all is `**` and not `*`, because `*` stops at `/` and the branches here are
   named `feature/…` and `chore/…`. A pull request from a fork is not decided by this file: Vercel's Git Fork
   Protection holds it until the owner authorizes it, and the checklist keeps that setting on.
3. `src/tests/hosting-config.test.ts` reads the file and fails on any other region or rule. What Vercel does with it is
   the owner's check, in `docs/pre-deploy-checklist.md`.

## Consequences

**Positive**

- The functions run next to the database.
- There are no preview deployments to build or to allow in Supabase Auth; the Vercel project needs the Production
  variable set only, not the Preview and Development ones ADR 0017 listed.
- The hosting rules are in the repository, where a change to them is reviewed.

**Negative**

- A pull request has no deployed copy to open. A change is seen on a local production build and through the six CI
  checks before it reaches `main`.
- ADR 0017's preview deployments, its preview addresses in the Redirect URLs and its Preview and Development variable
  sets no longer apply. Its body stays as written, as does ADR 0019's remark that a preview deployment's Google
  sign-in returns to the production address: there are none.
- `vercel.json` takes effect once the Vercel project is connected, so neither the region nor the branch rule can be
  tested before then.

## Alternatives Considered

- **An Ignored Build Step (`ignoreCommand` on `VERCEL_ENV`)** — rejected: Vercel still creates a cancelled deployment
  for every push, and it counts toward the plan's limits.
- **The dashboard switch only** — rejected: the owner wants the rule in the repository, reviewable.
- **`deploymentEnabled: false`** — rejected: it turns `main` off too.
- **A `*` catch-all** — rejected: it does not match `feature/x`.
