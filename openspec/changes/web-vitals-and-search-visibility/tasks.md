# Tasks

## 1. Crawler access <!-- judgement-heavy -->

- [ ] 1.1 (FR-1) Disallow `/auth/` instead of `/auth`; a test checks every sitemap path against the rules by prefix.
- [ ] 1.2 (FR-2) Add the `htmlLimitedBots` pattern (design D2); a test matches each required user agent and no ordinary browser.
- [ ] 1.3 (FR-1, FR-2) Verify on a production build: `/robots.txt`, and `og:title` inside `<head>` for each user agent of the spec.

## 2. Stored illustration size and change date <!-- judgement-heavy -->

- [ ] 2.1 (FR-3, FR-6, NFR-3) Migration of design D3 and D7; pgTAP covers the check, both RPCs, keep, replace, remove, a call without the new arguments, `has_function_privilege('anon', …)` false for both new signatures, and the column grants.
- [ ] 2.2 (FR-3) Return the output size from the re-encode and pass it through both write actions; tests cover a rotated JPEG, replace and keep.
- [ ] 2.3 (FR-6) Read the change date for the sitemap and set `lastModified` on poem entries only; unit tests cover both.
- [ ] 2.4 (FR-3, FR-6) Verify with `supabase test db` and `npm run typecheck && npm run test:coverage`.

## 3. Structured data <!-- judgement-heavy -->

- [ ] 3.1 (NFR-2) Serialiser, `JsonLd` component and exported `toCanonicalUrl` in `shared/lib/seo`; tests cover the hostile strings and an uppercase id.
- [ ] 3.2 (FR-5) Builders for home, author, poem, collection and breadcrumbs, rendered on public routes only; tests per page type, plus not-found and `/account`.
- [ ] 3.3 (FR-5) Describe the new `shared/lib/seo` files and the builders in `docs/architecture.md`; verify every named file exists.
- [ ] 3.4 (FR-5, NFR-2) Verify by parsing the JSON-LD blocks of a production build's pages.

## 4. Image loading and the held illustration box <!-- judgement-heavy -->

- [ ] 4.1 (FR-3) Hold the illustration's box from the stored size (design D4); component tests cover with and without a size.
- [ ] 4.2 (NFR-1) `fetchPriority="high"` on the hero, author photo and illustration, eager header logo; component tests check the attributes.
- [ ] 4.3 (FR-3, NFR-1) Verify in a browser on a production build: portrait and landscape files with CLS 0.1 or less at 412 px, and `fetchpriority="high"` on the hero preload.

## 5. Author line <!-- judgement-heavy -->

- [ ] 5.1 (FR-4) Author line under the title on the public page only, from the approved mockup; component tests cover both pages.
- [ ] 5.2 (FR-4) Verify in a browser on a production build: the line links to the author page and is absent under `/account`.
