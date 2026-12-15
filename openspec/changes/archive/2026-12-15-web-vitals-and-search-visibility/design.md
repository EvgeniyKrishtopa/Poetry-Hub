# Design

## Context

See proposal.md, "Why". Constraints that shape the approach:

- Cache Components: a user agent matched by `htmlLimitedBots` skips the prerendered shell and renders
  dynamically. Setting it replaces Next's default list.
- Next 16 streams metadata into `<body>` for every other user agent.
- A poem's content and `illustration_path` are written only by `create_my_poem` and `update_my_poem`; the
  collection and ordering functions update `collection_id` and `position` only. Column reads and function
  execution are granted one by one.
- The upload is already re-encoded on the server, after EXIF orientation is applied.
- The CSP has no `script-src` (ADR 0023), so an inline JSON-LD block needs no nonce.

## Goals / Non-Goals

**Goals:** the requirements of proposal.md with no new dependency.
**Non-Goals:** as in proposal.md, "Out of Scope".

## Decisions

### D1. The robots rule is `/auth/`
`/auth` holds only route handlers (`/auth/confirm`, the OAuth callback), never a page of its own. A test checks
the rules against the sitemap's paths by prefix, so a future rule cannot hide a listed page again.
`robots.ts` keeps using `AUTH_PATH`; only the rule adds the slash.

### D2. `htmlLimitedBots` is Next's default list plus named crawlers
The pattern lives in `shared/config` and `next.config.ts` imports it: the default list, then `Googlebot`,
`GPTBot`, `OAI-SearchBot`, `ChatGPT-User`, `ClaudeBot`, `Claude-SearchBot`, `Claude-User`, `PerplexityBot`,
`Perplexity-User`, `GrokBot`, `xAI-Grok`, `Bytespider`, `DeepSeekBot`, `MoonshotBot`, `ChatGLM-Spider`,
`PetalBot`, `Qwen`.
The last eight were added at the owner's request. Their vendors publish no crawler documentation we found, so the
names come from third-party lists; a wrong one only never matches, and a crawler that sends a browser's user
agent is not caught.
Rejected: `/.*/`, which would take the prerendered shell away from every visitor. Rejected: leaving Googlebot
streamed, which keeps the existing `crawler-discovery` requirement unmet.
Trade-off: the copied default list can fall behind Next. A test names the preview bots the spec requires.

### D3. Dimensions are stored with the poem
Columns `illustration_width`, `illustration_height` (`integer`, nullable). A check allows both null, or both
between 1 and 50,000,000 with a non-null `illustration_path`. `create_my_poem` and `update_my_poem` are dropped
and recreated with two trailing parameters that default to null, so the running app's calls still resolve
(an added parameter under `create or replace` would leave two overloads). `keep_illustration = true` keeps the
stored pair. The re-encode returns the size of its output, so the client never supplies it.
The migration repeats, for each new signature, the `revoke execute … from public, anon` and the grant to
`authenticated` of the original (a new function is executable by everyone by default), and grants `select` on
the three new columns to `anon` and `authenticated`. The function bodies keep `assert_not_restricted()` first,
the advisory lock and `poem_create_status`.
A direct API call can store any pair in range; it changes only the layout of the caller's own poem.
Rejected: a fixed frame (changes the look), dimensions in the file name (hidden contract), reading the file at
render time (a request per page).

### D4. The space is held by CSS from the stored pair
With a stored pair, the image's box has that aspect ratio and a width of
`min(column, 80vh × ratio)` before and after the file arrives, so a picture narrower than the column is
scaled up to it with its proportions kept, as `author-poems` FR-4 says; the file's own pixel width never caps it. Without it the current
`auto 16/9` classes stay. The held box is checked in a browser, not only in jsdom.

### D5. JSON-LD is built per feature, serialised in one place
`shared/lib/seo` (server-only) gets a pure serialiser that escapes `<`, `>`, `&` and U+2028/U+2029, a server
`JsonLd` component next to it (not in `shared/ui`, whose barrel client components import), and an exported
`toCanonicalUrl(path)` that `buildPageMetadata` and every builder share, so a JSON-LD `url` cannot differ from
the canonical link.
Each feature's builder is a pure module `model/<name>-json-ld.ts`, fed by data its page already reads (no new
query) and rendered by the public page's content component, never by `metadata/` or by the `PoemArticle` shared
with `/account`: home (`WebSite`, `Organization`), authors (`ProfilePage` with `Person`), poems
(`CreativeWork` with `author`, `datePublished`, `dateModified`, `genre`, `inLanguage`), collections
(`CollectionPage`), breadcrumbs (`BreadcrumbList`, opted into by a prop that only the `@breadcrumbs`
slot pages of indexable routes pass, so not the three `noindex` auth pages). schema.org has no poem type, so a poem is a `CreativeWork`; its full text is not repeated.
Settled while building it: `JsonLd` adds `@context`, so a builder returns a node without it; the home's `WebSite`
and `Organization` are one `@graph`, so the page carries a single block; the poem's `dateModified` comes from
`updated_at`, read with the poem's other columns (a column, not a new query) and kept as `Poem.modifiedAt`, a UTC
date like `publishedAt`; an author's `Person.description` is the «О себе» text as plain text, cut at the same
length as the page's meta description, and a collection's is its own text whole.

### D6. The author line is an optional prop of the shared poem article
The public page passes `{ name, href }`; the author's own pages under `/account` pass nothing.

### D7. `updated_at` on poems
`updated_at timestamptz not null default now()`, set to `created_at` for existing rows and to `now()` by
`update_my_poem`. The sitemap sets `lastModified` for poem entries only: authors and collections have no
reliable date, and an invented one is worse than none. Moving a poem between collections or reordering it is
not a change of the poem, so no trigger sets the column.

### D8. Image priority
`fetchPriority="high"` on the home hero, the author photo and the poem illustration, next to `preload`, which
does not set it. The header logo stops being lazy.

## Flows

### Saving a poem with an illustration

```mermaid
sequenceDiagram
  participant B as Browser
  participant A as Server Action
  participant S as Storage
  participant D as Postgres
  B->>A: title, text, genre, file
  A->>A: check fields, re-encode (body, width, height)
  alt file refused
    A-->>B: field error, nothing uploaded
  else file accepted
    A->>S: upload
    alt upload fails
      A-->>B: failure result
    else uploaded
      A->>D: create_my_poem / update_my_poem (path, width, height)
      alt refused or failed (restricted, limit, check violation)
        D-->>A: status or error
        A->>S: remove the new file (best effort)
        A-->>B: failure result
      else stored
        D-->>A: created / updated (replaced_path)
        A->>A: expire the author's tag, remove the replaced file
        A-->>B: success
      end
    end
  end
```

Before the app is released, the running app calls the recreated functions without width and height; the
defaults resolve the call and both columns stay null.

### A crawler matched by `htmlLimitedBots`

```mermaid
sequenceDiagram
  participant C as Crawler
  participant N as Next server
  participant D as Supabase
  C->>N: GET a public page
  N->>D: the page's cached reads
  alt found
    D-->>N: content
    N-->>C: 200, metadata in head, then the page
  else not found
    D-->>N: nothing
    N-->>C: not-found screen, noindex, no page type (a shown trail keeps BreadcrumbList)
  else unavailable
    D-->>N: error
    N-->>C: error screen, fallback metadata, no page type (a shown trail keeps BreadcrumbList)
  end
```

## Risks / Trade-offs

- [App released before the migration] → poem reads fail on missing columns → the migration ships first.
- [Both logo variants load eagerly] → two small SVG requests instead of one; accepted.
- [Held box differs from the final box] → browser check with a portrait and a landscape file.

## Migration Plan

1. `supabase db push`, then release the app.
2. Rollback: release the previous app; the new columns and parameters are unused by it.
