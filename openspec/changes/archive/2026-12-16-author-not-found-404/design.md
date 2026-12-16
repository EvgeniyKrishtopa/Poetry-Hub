## Context

`getPublicAuthor` (`src/features/authors/dal/public-authors.ts`) returns not-found for an id that fails `z.uuid()` before any cache is opened, otherwise reads through the cookie-less anon client; RLS `is_public_author_profile(id)` means a row with both names. No row means not-found, and an unreadable result is `unavailable` (the page component throws today). `src/app/loading.tsx` is the root fallback for every segment. Per the Next 16 docs, `notFound()` keeps its 404 only when it runs before any Suspense fallback or suspension that streams; a mid-stream `notFound()` leaves 200 and adds `noindex`, and a request-time check can also run in the Proxy before the page renders.

## Goals / Non-Goals

**Goals**
- Real 404 for a missing or malformed author id, 200 for a real author.
- No second source of truth for "does this author exist".
- `unavailable` never becomes 404.

**Non-Goals**
- Collections, poems and the other dynamic routes (the PROGRESS follow-up about collection pages answering 404 keeps them).
- Restricted authors (RLS does not filter them; they keep answering 200).
- Changing the not-found screen.

## Decisions

**D1. Spike first, two candidates in this order, each judged on a production build with `curl -i` on `/authors/nonexistent`, `/authors/foo.bar`, `/authors/<unused uuid>` and a real author, and on client navigation (a click on an author link).**

Earlier evidence: the `seo-metadata` spike (archive `2026-11-20-seo-metadata`, design D4, follow-up 6) already measured an unknown author id as 200 on Next 16.4.6 and put it down to the prerendered shell, calling a real 404 "a design of its own". The Next 16 docs give one recipe for exactly this: run the existence check and `notFound()` before any boundary, with no `loading` file above the page, and mark the route blocking with `export const instant = false`. On its own, a check in the page cannot work while the root `src/app/loading.tsx` wraps every segment, and moving `loading.tsx` alone breaks the build (runtime data outside Suspense). So the first candidate is the three parts together:
- (1) **Block recipe**: a check through the authors feature's own read (the one the page uses) at the top of the route, before any `<Suspense>` or suspending `await`; no `loading.tsx` above `/authors/[id]` (the root one is narrowed so other routes keep an identical loading state, or the route gets its own segment boundary below the check); `instant = false` on the route. Cost: `/authors/[id]` loses its prerendered shell for an unknown id and clicking an author link waits instead of showing a skeleton. That departs from ADR 0004's bullet 3 (routes under the root layout are partially prerendered); if this candidate wins, a new ADR supersedes that bullet for this route and this design records the two earlier positions it reverses (add-author-profiles accepted the soft 404 at Gate 1; the `seo-metadata` owner decision of 2026-11-20 said a real 404 needs fully dynamic pages).
- (2) **The proxy**, last: it adds a Supabase read per request to `/authors/<id>`, and prefetches of author links in the `/authors` list pass through it too; it needs either a new proxy → `features/authors` import or a copy of the existence rule in `shared/` (a second source of truth, which the goals forbid); `docs/architecture.md` limits the cookie-less client to `"use cache"` scopes; the matcher skips any path with a dot, so `/authors/foo.bar` would keep the soft 404 and the "not a UUID" scenario could not be met; and an outage would have to fail open. Chosen only if (1) fails and the owner accepts these costs.

The winner is written here with its evidence and a sequence diagram of its own flow. Scope: authors only. Poem and collection pages stay soft 404s (the rest of `seo-metadata` follow-up 6, the PROGRESS follow-up about collection pages). The diagram below is for candidate (1):

```mermaid
sequenceDiagram
    participant B as Browser
    participant R as Author route
    participant D as Author read (cached)
    participant S as Supabase
    B->>R: GET /authors/id
    R->>D: validate id, read author
    alt not a UUID
        D-->>R: not-found (no read)
        R-->>B: 404 + not-found screen
    else row found
        D->>S: select by id (anon, RLS)
        S-->>D: row
        R-->>B: 200 + page (streams)
    else no row
        D->>S: select by id (anon, RLS)
        S-->>D: no row
        R-->>B: 404 + not-found screen
    else Supabase error or unparsable row
        D->>S: select by id (anon, RLS)
        S-->>D: error
        R-->>B: error screen, never 404 (FR-2; the spike measured status 200)
    end
```

**D1 outcome (2026-12-16): candidate (1) works, and the owner withdrew the change.** Measured with `next build` and `next start` (Next 16.4.6) on a scratch copy of the project, against the local Supabase. "Missing" means `/authors/nonexistent`, `/authors/foo.bar` and an unused UUID; "bot" means a `Googlebot` user agent.

| Build | Missing, browser | Missing, bot | Real author |
| --- | --- | --- | --- |
| Unchanged | 200 | 200 | 200 |
| Check in the route + `instant = false`, root `loading.tsx` removed | 200 | 404 | 200 |
| The same + `generateStaticParams` returning `[{ id: "_" }]` | 404 | 404 | 200 |
| The same, root `loading.tsx` restored | 200 | 200 | 200 |

A working fix therefore needs all four: the check before any boundary, `instant = false`, a placeholder static param (without it the route has an empty prerendered shell whose stored status is 200), and no `loading.tsx` above the route. With Supabase unreachable, the same build answered 200 for a real id and for an unused one, and the server logged the author read failure and "Author page unavailable" on each request, so FR-2 holds.

Its price: the root `loading.tsx` has to be replaced by per-segment ones, with about seven pages moved into route groups; the author page loses its prerendered shell for an id not seen yet, so a click keeps the previous page until the read ends; and ADR 0004's bullet 3 would need a superseding ADR. The restructure, the loading state of the other routes, client navigation and the nested poem and collection pages were not tried. Candidate (2) was not tried, since (1) did not fail.

**D2. Withdrawal is a defined path, not a failure of the change.** If no candidate works without a large change, task 1.1 does these edits: delete `specs/author-profiles/spec.md` from this change, mark FR-1 and FR-2 withdrawn in `proposal.md` (the IDs stay, never renumbered), add the entry to `docs/deferred.md` with the spike's evidence, and add `<!-- deferred: docs/deferred.md -->` to tasks 1.2 and 1.3. "Large" means a change to more than the author route, its feature component and one shared check: moving `loading.tsx` for the whole app counts as large unless the loading state of the other routes stays identical (their tests stay green unchanged).

## Risks / Trade-offs

- [The check runs before the first boundary, so a slow read delays the first byte] → the read is the cached accessor the page already uses; not measured in the spike.
- [An outage reads as 404] → FR-2 and its scenario.
- [A page under `"use cache"` fixes the status at prerender] → the spike judges on a production build, not on `next dev`.
- [Client navigation to an author blocks with no skeleton under candidate (1)] → not tried in the spike; if it is not acceptable, the change is withdrawn per D2.

## Open Questions

None. Closed by the outcome below.
