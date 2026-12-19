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
