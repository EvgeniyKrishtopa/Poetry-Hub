## Why

`/authors/nonexistent` and `/authors/<unused-uuid>` answer HTTP 200 with the not-found text and `noindex`; only unknown routes such as `/no-such-page` answer 404 (production smoke run, 2026-12-15; a PROGRESS follow-up records the same for collections). Readers do not notice, but a search engine can treat these pages as live. The existing spec accepts it («the streamed status may be 200»); this change tests whether it can be fixed at a fair price.

## What Changes

**Withdrawn (owner, 2026-12-16).** The spike (design D1) found a working way to answer 404, and the owner judged its price too high for a page that is already `noindex`. No code and no spec changes; see `docs/deferred.md`. The text below is the original proposal.

- **FR-1** (withdrawn): a page request for `/authors/<id>`, where `<id>` is not a UUID or no public author has it, is answered with HTTP 404 and the not-found screen. An existing public author still answers 200.
- **FR-2** (withdrawn): when the author read is unavailable (Supabase down, unreadable row), the page does not answer 404: a short outage must not tell crawlers that real authors are gone. It keeps today's error screen.
- The way to get there is unknown: the root `src/app/loading.tsx` is a Suspense boundary around every page, and a boundary that streams commits status 200 before the page can decide (Next 16 docs, streaming and `notFound()`). Task 1.1 is a gated spike (design D1). If it fails, FR-1 and FR-2 are withdrawn and recorded in `docs/deferred.md`; see task 1.1 for the artifact edits.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

None. The planned change to `author-profiles` was withdrawn with FR-1 and FR-2.

## Impact

Documentation only: this change folder and `docs/deferred.md`.
