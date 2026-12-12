# Proposal

## Why

A Lighthouse 13 audit of the production build (2026-12-12, seven public pages) found that `robots.txt` blocks
every author, poem and collection page: `Disallow: /auth` matches by prefix, so it also matches `/authors`. The
audit also found a layout shift on the poem page (CLS 0.44 on mobile), mobile LCP above 2.5 s on three pages,
page descriptions outside `<head>` for several crawlers, and no structured data. The app is not deployed yet, so
none of this has cost traffic, and all of it should be fixed before the first deploy.

## What Changes

- **FR-1** `robots.txt` stops matching public pages: the auth rule covers only the paths under `/auth/`.
- **FR-2** Googlebot and the AI answer crawlers receive a public page's metadata inside `<head>`.
- **FR-3** The poem page holds the exact space of its illustration before the file arrives. The illustration's
  width and height are stored at upload.
- **FR-4** The poem page shows the author's name, linked to the author page, under the title.
- **FR-5** Public pages carry schema.org structured data (JSON-LD).
- **FR-6** The sitemap gives each poem the date of its last change.
- **NFR-1** Each public page's main above-the-fold image is requested with high priority.
- **NFR-2** Text written by users cannot break out of the structured data block.
- **NFR-3** The migration can be applied before the app is released: the running app keeps working.

## Capabilities

### New Capabilities

- `structured-data`: the machine-readable description of public pages.
- `page-speed`: loading behaviour of public pages that visitors and ranking systems measure.

### Modified Capabilities

- `crawler-discovery`: the robots rules, which crawlers get tags in `<head>`, and poem dates in the sitemap.
- `author-poems`: the poem page shows an author line and holds the illustration's space.

## Impact

- Code: `features/seo`, `features/poems`, `features/poem-management`, `features/authors`, `features/collections`,
  `features/home`, `features/breadcrumbs`, `features/site-header`, `shared/lib/seo`, `shared/lib/image-file`, `shared/config`,
  `next.config.ts`.
- Database: one migration on `public.poems` (three columns, `create_my_poem` and `update_my_poem` recreated).
  It is pushed before the app.
- One visible change: the author line on the poem page.

## Out of Scope

- Downscaling and converting uploaded images (the 4 MB original stays the share image). Separate change.
- Unused JavaScript, legacy polyfills, render-blocking CSS.
- `llms.txt`, and any rule that treats AI training crawlers differently: every crawler stays allowed.
- A real 404 status for missing content.
- Question-and-answer text on the about page (Contentful content, the owner's).
- Dimensions for illustrations uploaded before this change: they keep today's behaviour until replaced.

## Risks

- A crawler matched by FR-2 gets a page rendered on request instead of the prerendered shell, so its first byte
  is later. Visitors are not affected.
- Local measurements serve database images without optimisation, so the poem page's LCP there overstates what
  a hosted deploy shows. The hosted number is unmeasured until after the first deploy.

## Mockups

Approved by the owner, Claude Design: https://claude.ai/artifact/GCN2BZQF5eG454fA1PZG8z#play-15dd8cd198dd

| Screen | Boards |
| --- | --- |
| Public poem page, author line | `YtPoemAuthor` (with and without an illustration, without a genre), `YtPoemAuthor2` (long name, hover, keyboard focus); each in light and dark, 1280 and 390 px |
