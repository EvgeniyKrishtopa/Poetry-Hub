# Test plan

One row per acceptance criterion (scenario) of the spec deltas.

| Requirement | Test | Level |
| --- | --- | --- |
| FR-1 robots content | The robots rules list `/account`, `/auth/`, `/api`, no `/admin`, `Allow: /`, the sitemap URL | unit |
| FR-1 author pages are crawlable | No path built by the sitemap entries starts with a `Disallow` value | unit |
| FR-1 robots not redirected | A signed-out request for `/robots.txt` answers 200 | end-to-end |
| FR-2 crawlers get tags in head | The pattern matches every listed user agent and Next's preview bots, and no ordinary browser | unit |
| FR-2 crawlers get tags in head | On a production build, each user agent gets `og:title`, description, image and canonical inside `<head>` of a poem page | end-to-end |
| FR-6 edited poem | An entry for a poem saved later has `lastModified` of the later date | unit |
| FR-6 edited poem | Saving a poem moves `updated_at`; moving or reordering it does not | integration |
| FR-6 entries without a date | Author, collection and fixed entries have no `lastModified` | unit |
| FR-9 public content is listed (kept) | Existing sitemap entry tests | unit |
| FR-9 empty collection left out (kept) | Existing sitemap entry tests | unit |
| FR-9 poems of a missing author left out (kept) | Existing sitemap entry tests | unit |
| FR-9 private pages never listed | Existing sitemap test, segment match on `/auth/` | unit |
| FR-9 more than 1000 poems (kept) | Existing paging test of the poem refs read | unit |
| FR-9 failed read (kept) | Existing sitemap test: a failed read throws | unit |
| NFR-6 preview bot gets the tags | Covered by the two FR-2 rows | end-to-end |
| FR-3 portrait does not move the text | A poem view with a stored size sets the ratio and width cap and drops the 16:9 classes | unit |
| FR-3 portrait does not move the text | Slow image at 412 px: the title does not move, CLS 0.1 or less, portrait and landscape | end-to-end |
| FR-3 replaced illustration | Replace stores the new file's size, keep leaves it, remove clears it; a rotated JPEG stores the upright size | integration |
| FR-3 older illustration | A poem view without a size keeps the current classes | unit |
| NFR-3 old app, new database | Create and update without the new arguments succeed and leave both columns null; execute stays revoked from `anon` | integration |
| FR-4 full poem | The public poem page shows image, title, author link, text, date and genre in that order | unit |
| FR-4 full poem | The own poem page under `/account` shows no author line | unit |
| FR-4 no illustration (kept) | Existing poem view test | unit |
| FR-4 no genre (kept) | Existing poem view test | unit |
| FR-4 genre renamed (kept) | Existing genre name test | unit |
| FR-4 epigraph, separator, indent (kept) | Existing Markdown tests and browser scenario | end-to-end |
| FR-4 Markdown rendered (kept) | Existing Markdown test | unit |
| FR-4 markup not interpreted (kept) | Existing Markdown test | unit |
| FR-4 date independent of time zone (kept) | Existing row mapping test | unit |
| FR-4 portrait illustration | A 2:3 picture is whole and at most 80% of the viewport high | end-to-end |
| FR-5 poem page | The poem builder gives name, author URL, both dates, genre, image, canonical URL | unit |
| FR-5 poem page | Breadcrumb builder: names and positions in order, `item` only for linked ones; no list on the three auth pages | unit |
| FR-5 home | The home builder gives `WebSite` and `Organization` with the logo | unit |
| FR-5 author page | The author builder gives `ProfilePage` with `Person`, image when present, no empty `description` | unit |
| FR-5 collection page | The collection builder gives author and `hasPart`, no empty `description` | unit |
| FR-5 nothing to describe | Not-found and unavailable poem pages render no `CreativeWork`; a shown trail keeps its list | unit |
| FR-5 private pages | Account pages and the own poem page render no JSON-LD | unit |
| NFR-2 hostile title | The serialiser output holds no `</script>` and parses back to the same string | unit |
| NFR-1 hero photo | The hero image carries `fetchpriority="high"` | unit |
| NFR-1 hero photo | On a production build the hero preload carries `fetchpriority="high"` | end-to-end |
| NFR-1 author photo and illustration | Both images carry `fetchpriority="high"` | unit |
| NFR-1 logo | Neither logo image has `loading="lazy"` | unit |
