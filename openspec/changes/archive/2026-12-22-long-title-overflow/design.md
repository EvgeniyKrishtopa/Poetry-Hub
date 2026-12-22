# Design

## Context

See proposal.md. The limit is a named constant per feature (`TITLE_MAX_LENGTH`, `COLLECTION_TITLE_MAX_LENGTH`)
and an inline check constraint on `poems.title` and `collections.title`; the database functions rely on those
checks. Long words already wrap (`overflow-wrap: anywhere` on `body`). Text fields have no counter; the Markdown
editor has one (`formatCharacterCounter`).

## Goals / Non-Goals

**Goals:** one limit of 60 in all three layers; line caps with CSS only.

**Non-Goals:** a shared "clamped title" component, cutting displayed text in code (in data or on the server) to fit the line caps, custom tooltip components (the breadcrumb hint is the native `title`
attribute). The
one-time cut of over-long stored titles (D4) is a limit change, not a display cap.

## Decisions

### D1. Line caps are CSS utilities at each place
`line-clamp-2` / `line-clamp-1` (Tailwind v4) on the element that holds the text. The text stays whole in the DOM
(NFR-1). Cutting strings in code was rejected: it depends on screen width and loses text for assistive technology.
A shared component was rejected: it would wrap one class name.

### D2. Which element is capped
`line-clamp` sets `overflow: hidden`, which clips what a link draws outside its box (not its own outline). The home
latest title link has a hover `::before` strip and a shift-and-scale transform, so an inner `span` is capped there.
A link with nothing outside its box is capped itself. A capped or cap-holding link must be block-level
(`block w-fit`, or a flex item). In a flex row the flex item needs `min-width: 0`.

### D3. Counter is an optional `TextField` prop
`TextField` gets `counter?: { length: number; maxLength: number }`, rendered with `formatCharacterCounter` and added
to the input's `aria-describedby` next to the error. With a counter, the error and the counter share one row under the
input (error left, counter right), as in the Markdown editor. The alternative, a counter written in each of the two feature
forms, would duplicate the id wiring `TextField` owns. Each feature exports one title-length function that its schema's
rule and its counter both call (`poemTitleLength` beside `poemTextLength`; `collectionTitleLength`), so the counter
and the error never disagree. The counter copies the Markdown editor's tone and `tabular-nums` classes. The input gets no
`maxLength` attribute.

### D4. One migration: cut, then tighten
For both tables: trim, take the first 60 code points (`left`), trim the end again with the same blank class as
the existing checks, update only rows over 60, then drop `poems_title_check` / `collections_title_check` and add
them with 60. Poems also get `updated_at = now()`, since their text shown to search engines changed. A trigger
that keeps old long titles was rejected by the owner: the only long titles are test data.

### D5. Balanced headings and the crumb hint
`text-balance` on the `h1` of the poem view, both collection pages and the author page. Browsers without it wrap as
today. Each crumb carries `title={label}`; the accessible name still comes from the text.

## Risks / Trade-offs

- [The cut loses the tail] → owner accepted; a dump before applying it where the titles matter.
- [The old app accepts 80 while the database refuses over 60] → the app is not deployed yet; push the migration
  and deploy together.
- [Two different long titles look the same after «…»] → the full title is on the poem page.
- [jsdom does not lay out text] → unit tests assert the cap class; real line counts are checked in a browser.

## Migration Plan

1. Local database, the only one with long titles today: `supabase db dump --local` if wanted, then
   `npx supabase migration up` (no reset), check the titles, and only then `supabase db reset` for the SQL tests.
2. Hosted: no project exists yet; the first push of `docs/pre-deploy-checklist.md` applies every migration to an
   empty database with `--remote=<ref>`. For a hosted database that already holds poems: dump first, then push and
   deploy the app together.
3. Rollback: restore the 80 checks by a new migration; cut titles come back only from a dump.
