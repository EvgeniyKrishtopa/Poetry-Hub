# Tasks

## 1. Cookieless page-view analytics <!-- judgement-heavy -->

- [x] 1.1 Add `@vercel/analytics` at an exact version (the owner runs `npm install --save-exact @vercel/analytics`;
  agents are denied installs). Implements FR-1; verify `npm run deps:audit` passes.
- [x] 1.2 Add the address-redacting function in `src/features/analytics/model/`. Implements FR-2, FR-3; it also
  drops `/admin` paths; verify its unit tests for query, fragment, plain path, `/admin`, and unreadable address pass.
- [x] 1.3 Add `SiteAnalytics`, export it from `src/features/analytics/index.ts`, render it in `src/app/layout.tsx`.
  Implements FR-1, FR-2, NFR-1; verify the component and root layout tests pass.
- [x] 1.4 Add `_vercel/` to the exclusions of the `src/proxy.ts` matcher. Implements security-headers FR-8; verify the matcher test
  shows `/_vercel/insights/view` is skipped and pages still match.
- [x] 1.5 Add the not-admin gate to `src/features/admin/` and wrap `<SiteAnalytics />` with it in the layout.
  Implements FR-3; verify its tests for guest, reader, admin, admin without second factor, and unavailable pass, and
  on
  `npm run dev` that a guest's page view is logged in the console and, after signing in as admin, no further one is.

## 2. Remove the cookie panel <!-- isolated -->

- [x] 2.1 Delete `src/features/cookie-consent/` and its use in `src/app/layout.tsx` and `SiteFooter`, with the styles
  and comments that exist only for the panel. Implements the cookie-consent removals and site-footer FR-3; verify
  the footer and root layout tests pass with three items and no panel, and `npm run knip` is clean.
- [x] 2.2 Delete the `cookie-consent-*` browser scenarios and their support file; remove the panel steps from the
  other scenarios. Implements site-footer FR-3, layout-consistency FR-5, FR-6 and FR-10, and interaction-styling FR-6 (its hover
  check moves to «Связаться с нами»); verify no file under
  `tests/web-qa-scenarios/` mentions the panel and the footer and column scenarios pass.
## 3. Documentation, deploy checklists, final checks <!-- isolated -->

- [x] 3.1 Write ADR 0035 and mark ADR 0033 superseded by it; update `README.md` and `docs/` (architecture, business
  features, design system, state management). Implements FR-1; verify no doc outside ADRs, archives and history notes
  describes the panel as present or says no analytics is connected.
- [x] 3.2 Update the `docs/environment.md` Deploy checklist and `docs/pre-deploy-checklist.md`: enable Web Analytics;
  rewrite the privacy policy's cookie section (only necessary cookies, no panel, visits counted by Vercel Web
  Analytics without cookies); drop the panel check on a phone; after the deploy check that visits and countries
  appear, addresses carry no query, no analytics cookie or storage
  entry appears, a guest is counted and the signed-in admin is not. Add the analytics script to the script list of
  the CSP plan in `docs/security-post-deploy.md`. Implements FR-1, FR-2, NFR-1; verify the items are there.
- [x] 3.3 Run `npm run typecheck && npm run lint && npm run test:coverage && npm run build && npm run knip` without
  environment variables. Implements NFR-2; verify all pass and `/`, `/privacy`, `/about` are not marked `ƒ`.

## Workflow follow-up

- At archive, delete `openspec/specs/cookie-consent/`: the change removes all its requirements.
