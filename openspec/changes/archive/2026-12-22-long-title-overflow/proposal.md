# Proposal

## Why

Titles of poems and collections are limited to 80 characters and nothing caps the lines they take, so one long
title stretches a home card and its whole row and pushes lists and the breadcrumb trail down. This is fixed before
the first deploy, while the only stored titles are the owner's test data.

## What Changes

- **BREAKING**: a poem title and a collection title are at most 60 characters (code points) instead of 80, in the
  forms, on the server and in the database.
- **BREAKING**: the database update cuts every stored title longer than 60 characters. The cut tail is lost
  (owner decision 2026-12-21).
- Both title fields show a live counter such as «45 / 60».
- On the home page a poem title and an author name take at most 2 lines, ending with «…».
- The same 2-line cap applies to title lists on the author page, both collection pages (public and owner's) and the owner's board and selection.
- Each breadcrumb label takes at most 1 line, ending with «…».
- The large heading of the poem, collection and author pages wraps into lines of balanced length.
- Pointing at a breadcrumb label shows its whole text.

## Requirements

- FR-1: Poem and collection titles are at most 60 characters; longer input is kept in the field and refused with «Не более 60 символов.».
- FR-2: The database refuses a title over 60 characters and the update cuts longer stored titles to fit.
- FR-3: Both title fields show the counter «<length> / 60», in the error colour above the limit.
- FR-4: On the home page a poem title and an author name take at most 2 lines with «…».
- FR-5: In the author page, collection page, owner's board and selection lists a title takes at most 2 lines with «…».
- FR-6: Each breadcrumb label takes at most 1 line with «…»; pointing at it shows the whole text.
- FR-7: The heading of the poem, collection and author pages wraps into balanced lines and is never cut.
- NFR-1: Cutting is visual only: the whole text stays in the page, so it is read in full by assistive technology.

Acceptance criteria are the scenarios of the delta specs.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `poem-management`: title limit 60 (FR-1), stored titles cut (FR-2), title counter (FR-3).
- `collection-management`: title limit 60 (FR-1), stored titles cut (FR-2), title counter (FR-3).
- `layout-consistency`: line caps and balanced headings (FR-4 to FR-7, NFR-1); long-word examples use 60 letters.

## Out of Scope

- The poem text, and the heading and text of a poem page: never cut.
- Folding a long collection description behind a «show all» button.
- Author name limits, description limits, and admin pages.
- Titles quoted inside notices and dialogs.

## Impact

- `poem-management`, `collection-management`: constants, form fields, tests.
- `shared/ui/TextField`: an optional counter.
- `home`, `poems`, `collections`, `collection-management`, `work-ordering`, `breadcrumbs`: styles only.
- One Supabase migration; SQL tests; two browser scenarios in `tests/web-qa-scenarios/` that use 80.
- No new dependency.

## Mockups

Approved Claude Design canvas: https://claude.ai/artifact/J4TzxKMWTqSz5Km636MRTL#page-98f9ef582ff7 (page «Длинные заголовки», light and dark; boards at 320, 390 and 896 px).

| Screen | Boards |
|---|---|
| `/` | `LtHome-*` |
| Author page | `LtAuthor-*` |
| Public and owner's collection pages | `LtColl-*`, `LtCollMine-*` |
| Board | `LtBoard-*` |
| Collection forms and poem selection | `LtCollNew-*`, `LtCollEdit-*` |
| Poem forms | `LtWorkNew-*`, `LtWorkEdit-*` |
| Title field states | `LtField-*` |
| Poem page | `LtWork-*`, `LtWorkWord-*` |

Only the long-title behaviour is taken from the boards. Their other content (card excerpts, counts, dates, badges,
field borders) is illustration and is not part of this change.
