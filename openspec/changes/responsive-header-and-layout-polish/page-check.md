# Page check (task 8.1, layout-consistency FR-9)

Run on 2026-12-08 against the local stack, every route at 320, 390, 640, 896 and 1440 px. A script measured
horizontal scroll, content past the column, clipped text, button size and label width, the left edge of
borderless buttons and input type size; the flagged screens were looked at by eye.

«Pass» means all five widths pass. «Fixed» means a finding below was fixed and the route passed the re-run.

| Route | Guest | Signed-in author | Admin |
| --- | --- | --- | --- |
| `/` | pass | pass | pass |
| `/authors` | pass | pass | pass |
| `/authors/[id]` | pass | pass | pass |
| `/authors/[id]/poems/[poemId]` | pass | pass | fixed (1) |
| `/authors/[id]/collections/[collectionId]` | pass | pass | pass |
| `/about`, `/privacy` | pass | pass | pass |
| unknown address (not found) | pass | pass | pass |
| `/login`, `/signup` | pass | — | — |
| `/reset-password` (new password, from the letter's link) | pass | — | — |
| `/account` | — | fixed (1) | pass |
| `/account/author` | — | pass | pass |
| `/account/poems` | — | fixed (1) | pass |
| `/account/poems/new` | — | pass | pass |
| `/account/poems/[poemId]` | — | pass | pass (A) |
| `/account/poems/[poemId]/edit` | — | fixed (1) | pass (A) |
| `/account/poems/collections/new` | — | pass | pass (A) |
| `/account/poems/collections/[collectionId]` | — | fixed (1) | pass (A) |
| `/account/poems/collections/[collectionId]/edit` | — | fixed (1) | — (A) |
| `/account/poems/collections/[collectionId]/poems` | — | pass | — (A) |
| `/admin` | — | — | fixed (1) |
| `/admin/home` | — | — | fixed (2) |
| `/admin/violations` | — | — | pass |
| `/admin/verify` (before the code) | — | — | pass |

(A) The seeded admin has no public author profile, so it owns no poem or collection. Opened with another
author's ids, the poem and collection pages show the not-found screen, and the new-collection page shows the
fill-in-your-name notice. The account pages have no admin-only part, so an admin with works of their own would see
the author's screens; the edit and poems pages of a collection were not opened separately.

Dialogs and states, at 320, 390 and 896 px: contact (fixed (3)), unsaved-changes leave, delete poem, delete
collection, warn, ban, add to the review list, admin delete, changed poem and collection forms (fixed (1)),
profile field editor, changed collection poems list, a review list with an open case.

## Findings

1. A borderless button that wrapped onto its own line started 16 px inside the column (FR-6). Such rows are now a
   column below 50em, with each borderless label on the column's edge (owner's decision, 2026-12-08).
2. The home curation rows kept their content 9 px inside the column at both sides (FR-6). The rows are pulled out
   to the column's edges and «Убрать» aligns its text with the right one.
3. The contact dialog's fields took the footer's 14 px type (FR-8). `FIELD_INPUT_CLASS` now sets 16 px.

The code review then found one state the check had missed, since its poem had no illustration: on the poem edit
form «Удалить иллюстрацию» wrapped onto its own line, 16 px inside the column. Fixed as in (1) and measured with
a chosen file at 320, 390, 640 and 896 px.

The two longest button labels, the Google sign-up button on `/signup` and the return-to-poem button of the poem
edit form, fit their column at 320 px: no change was needed.

Nothing found falls outside these rules, so `docs/deferred.md` gets no entry from this check.

## Footer columns (task 9.1, site-footer FR-3)

Run on 2026-12-08 on `/`, each width also after a failed cookie reset (the request was aborted).

| Width | Items | Notice | Result |
| --- | --- | --- | --- |
| 320, 390, 419 px | one column | above | pass |
| 420, 599 px | two columns, rows 16 px apart | above | pass |
| 600, 640, 896, 899 px | two columns | left, items at the right edge | pass |
| 600 px, notice «2026–2027» | two columns | above | fixed (4) |
| 900, 1440 px | one row | left | pass |
| 840 and 1440 px, 32 px default text | two columns | above | fixed (4) |
| 839 px, 32 px default text | one column | above | pass |
| 1800 px, 32 px default text | one row, items wrapping | left | pass |

In two columns the failed-save alert was exactly as wide as the columns; no footer label wrapped there. The
footer never passed its column and added no horizontal scroll. The «2026–2027» notice was typed into the page,
since the footer's year comes from the server's cache.

4. The notice and the two columns did not fit side by side: 17 px past the column at 600 px, and horizontal
   scroll with 32 px text. The notice now stands above the navigation there (owner's decision, 2026-12-08).

Seen outside the footer: at 390 px with 32 px default text `/` scrolls 25 px sideways, from the hero's heading
and button. The footer's items stay within the column there.
