# UI Plan

Value source: described. The epigraph's place, the bold title, the row with the count and the arrow were chosen by the
owner on 2027-01-01 on a local comparison page built with the site's fonts and colours; the values below are its values
in the project's tokens. A Claude Design link, if it comes (`docs/claude-design.md`), replaces "described".

| Screen | States | Components | Value source |
|---|---|---|---|
| `/authors/<id>/poems/<poemId>` and `/account/poems/<poemId>` | short lines, an epigraph wider than the lines, a line longer than the column (FR-1) | `PoemView`, `MarkdownText` (changed: the poem variant is as wide as its content) | described |
| The editor's «Просмотр» on the add and edit pages | the same three (FR-1) | `MarkdownEditor`, `MarkdownText` | described |
| `/authors/<id>` | collection closed, open, hover and focus on its button; counts in the three word forms; total line (FR-2, FR-3, FR-5); `empty`: no poems, so no total; `error`: poems unavailable, so no total and no section; collections unavailable: the total and the existing text | `PublicCollectionsSection` (changed), `PoemTitleList`, new `AuthorPoemsTotal`: the total needs only the poems read, and both sections may be absent | described |
| `/account/poems` | collection closed, open, empty (no button, «0 произведений»); a poem held over a closed collection: target look and the held poem alone under the title; a collection held; sending: handles disabled, buttons not; a refused move: danger `Alert`; `offline` and slow: `ConnectionNotice`, handles disabled; `loading`: closed rows (FR-3, FR-4, FR-5) | `SortableWorkBoard` / `BoardRow` (changed), `Alert`, `ConnectionNotice`; new `CollectionToggle`: the arrow button, kept out of `BoardRow`, which poems use too | described |
| `/account/poems/collections/<id>` | the flat list with handles; a poem held; sending; a refused move; a stale move, also one that leaves no poems (the alert alone); `offline` and slow: handles disabled, one notice above the buttons; `empty`: no heading, no list; `loading`: handle placeholders in the existing skeleton (FR-6) | `BoardRow`, `Alert`, `ConnectionNotice` (the page's own); new `CollectionPoemsOrder`: the board's drag pattern for one list | described |
| `/authors/<id>` and `/authors/<id>/poems/<poemId>` for an admin | not chosen: the button; chosen: no button; added or already in the list: the message alone, with focus; limit, not found, failed: the message and the button (FR-7) | `AddToHomeButton` (changed), `Alert`, `Button` | described |

Values, all existing tokens:

| What | Value |
|---|---|
| collection title in the two lists | `text-lg`, `font-bold`, text face, `foreground`; `title-hover` on hover and focus |
| count, total line | `text-sm`, `muted`; the count never wraps and stands before the arrow |
| arrow button | 32 px circle like the drag handle, 20 px `ChevronDown`, `muted`; on hover `surface` fill and `foreground`; focus ring `accent`; turned 180° when open, 150 ms, none under reduced motion |
| a title of two lines | the count and the arrow stay on its first line |
| epigraph | 14 px, italic, `muted`, right-aligned, at most 28em, as today |

Not visible on a screen, so in no row: NFR-1, NFR-2, NFR-3.
