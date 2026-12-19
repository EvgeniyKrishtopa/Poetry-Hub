# Design

## Context

`BreadcrumbsLoader` calls `getOwnPoemTitle` / `getOwnCollectionTitle`, which go through `getOwnPublicAuthor` to
`getMyAuthorProfile` (cookie client and an rpc). Nothing on that path awaits `connection()` or checks the
session. The trail is a parallel route slot, so it renders on its own, without the page's `requireSession()`:
on a production build supabase-js reads the clock during prerender, and after sign-out it calls an rpc that
`anon` may not execute. `getSessionState()` awaits `connection()` first, is cached per request and never throws.

Long words: `overflow-wrap` is `normal` except in a few elements that set it one by one.

## Goals / Non-Goals

**Goals:** no false errors from the owner's trails; no sideways scroll from a long word.
**Non-Goals:** moving the session check into `authors`; changing what any trail shows.

## Decisions

### D1. The two title reads check the session first

`getOwnPoemTitle` and `getOwnCollectionTitle` await `getSessionState()`; when it says signed out they return the
existing `unavailable` result without reading. Signed in and `unknown` go on as today. The trail therefore looks
exactly as before in every case.

```mermaid
sequenceDiagram
  participant T as BreadcrumbsLoader
  participant D as own title read (dal)
  participant A as auth getSessionState
  participant S as Supabase
  T->>D: getOwnPoemTitle(id)
  D->>A: getSessionState()
  A->>A: await connection()
  A->>S: getClaims()
  alt signed out
    D-->>T: unavailable (no read)
  else signed in or unknown
    D->>S: own profile, then the title
    D-->>T: title or failure
  end
```

Alternatives:
- `await connection()` alone in the trail: fixes the prerender error, not the sign-out line.
- The check inside `getMyAuthorProfile`: covers every future caller, but changes `authors`' result and reaches
  its other callers (account pages, owner link) that have no defect today.
- The check in `BreadcrumbsLoader`: breadcrumbs would import `auth`, and a future caller of a title read would
  miss the check.

`getOwnPoem` / `getOwnCollection` stay as they are: their other callers already check the session before reading.

### D2. One inherited wrap rule on `body`

`body { overflow-wrap: anywhere; }` in `globals.css`. It inherits, so it covers headings, cards, lists, the
trail, notices, dialogs and anything added later. `anywhere`, not `break-word`: only `anywhere` lowers a flex or
grid item's minimum width, which is what lets the item shrink. `white-space: nowrap` still wins, so buttons and
badges keep one line.

An element with its own `overflow-wrap` does not inherit the rule. The existing `anywhere` and `break-all` ones
match it or break more freely, so they stay (one is asserted by a test). The one `break-words` element, the name
on `/account/author` (`NameFieldEditor`), loses that class: `break-word` keeps the item's minimum width at the
whole word.

Alternative: a class on each title and name. More edits, and the next new list forgets it.

## Risks / Trade-offs

- [With `anywhere` a squeezed flex item can break an ordinary short word instead of pushing its neighbour] →
  check header, footer, admin rows, forms and the work board at 320 px in a browser; where it happens, the fix
  depends on the text: the app's own label (menu, badge) gets `shrink-0`; a user's title or name keeps wrapping and
  the neighbouring element is changed instead.
- [jsdom has no layout] → the rule gets a CSS test; the real proof is the browser check.
- [The prerender error appears only on a production build] → unit tests cover the order of calls; the log is
  checked by hand on `next build && next start`.

## Migration Plan

No data or configuration change. Rollback is reverting the commits.
