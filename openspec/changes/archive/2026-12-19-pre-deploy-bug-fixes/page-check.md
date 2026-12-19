# Page check

## Owner pages with an id (task 1.4, 2026-12-19)

`npm run build`, then `next start -p 3100` against local Supabase, with email delivery on and Sentry off. Signed in
as `author5@example.test`; the collection was created for the check and deleted after it.

| Step | Trail ends with | New server log lines |
| --- | --- | --- |
| `/account/poems/<poem id>` | the poem's title | none |
| `/account/poems/<poem id>/edit` | the title, then «Редактирование» | none |
| `/account/poems/collections/<id>` | the collection's title | none |
| `/account/poems/collections/<id>/edit` | the title, then «Редактирование» | none |
| `/account/poems/collections/<id>/poems` | the title, then «Произведения сборника» | none |
| Sign out from the poem page (lands on `/login`) | | none |
| Sign out from the collection page (lands on `/login`) | | none |

The whole log holds only Next's start-up lines: no prerender error, no failed profile read, no `42501`.

## Long words (task 2.4, 2026-12-19)

`next dev -p 3100` against local Supabase, in Chromium through Playwright. Test data, removed afterwards: an
80-letter poem title (two poems) and collection title, 60-letter first and last names, and a long unbroken word in
a poem's text, a collection's description and the author's «about» text. The poem and the author were featured on
the home page through the admin buttons first.

On every row: no sideways scroll, no word shorter than 20 letters broken across lines, button labels on one line.

| Widths | Signed in as | Pages, dialogs and notices |
| --- | --- | --- |
| 320, 390 | admin | home, `/authors`, author, both poems, collection, `/account`, `/admin`, `/admin/home`, `/admin/violations`, `/about`, `/privacy` |
| 320, 390 | admin | dialogs: add to violations (poem, collection), delete poem, delete collection, send warning, early block, ban |
| 320, 390 | the author | home, `/account`, `/account/author`, `/account/poems`, `new`, poem, poem edit, `collections/new`, collection, collection edit, collection poems |
| 320, 390 | the author | dialogs: delete poem, delete collection |
| 320 | the author | notices: poem deleted, collection deleted |
| 320 | guest | `/login`, `/signup`, `/reset-password` (without a recovery link it lands on `/login`), `/about`, `/privacy` |
| 896 | admin | home, both poem pages, collection |

Control: with `overflow-wrap: normal` forced back, `/account/author` and the owner's poem page scroll about
1000 px sideways at 320 px, so the check does see the defect.

No ordinary word broke anywhere, so no file beyond those of tasks 2.1 and 2.2 changed for layout.
Not opened: the new-password form (it needs a recovery link) and the work board's mid-drag messages (screen
reader text only).
