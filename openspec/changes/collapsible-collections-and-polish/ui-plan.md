# UI Plan

Value source: the approved Claude Design canvas https://claude.ai/artifact/J4TzxKMWTqSz5Km636MRTL (owner, 2027-01-02), read artboard by artboard. A
link below opens the 1440 px light artboard; the same name with `320` or `dark` is its other width or theme. The canvas
draws pages without the parts this change doesn't touch (the photo, the button row of `/account/poems`): they stay.

| Screen | States | Components | Value source |
|---|---|---|---|
| `/authors/<id>/poems/<poemId>` and `/account/poems/<poemId>` | short lines, an epigraph wider than the lines, a line longer than the column (FR-1) | `PoemView`, `MarkdownText` (changed: the poem variant is as wide as its content) | Claude Design: [`RwWork-short`](https://claude.ai/artifact/J4TzxKMWTqSz5Km636MRTL#artboard-RwWork-short-1440-light), `RwWork-wide`, `RwWork-long` |
| The editor's «Просмотр» on the add and edit pages | the same three (FR-1) | `MarkdownEditor`, `MarkdownText` | Claude Design: [`RwPrev-short`](https://claude.ai/artifact/J4TzxKMWTqSz5Km636MRTL#artboard-RwPrev-short-1440-light), `RwPrev-wide`, `RwPrev-long` |
| `/authors/<id>` | collection closed, open, hover and focus on its button; counts in the three word forms; total line (FR-2, FR-3, FR-5); `empty`: no poems, so no total; `error`: poems unavailable, so no total and no section; collections unavailable: the total and the existing text | `PublicCollectionsSection` (changed), `PoemTitleList`, new `AuthorPoemsTotal`: the total needs only the poems read, and both sections may be absent | Claude Design: [`RwAuthor-closed`](https://claude.ai/artifact/J4TzxKMWTqSz5Km636MRTL#artboard-RwAuthor-closed-1440-light), `RwAuthor-open`, `-hover`, `-none`, `-failc` |
| `/account/poems` | collection closed, open, empty (no button, «0 произведений»); a poem held over a closed collection: target look and the held poem alone under the title; a collection held; sending: handles disabled, buttons not; a refused move: danger `Alert`; `offline` and slow: `ConnectionNotice`, handles disabled; `loading`: closed rows (FR-3, FR-4, FR-5) | `SortableWorkBoard` / `BoardRow` (changed), `Alert`, `ConnectionNotice`; new `CollectionToggle`: the arrow button, kept out of `BoardRow`, which poems use too | Claude Design: [`RwMine-closed`](https://claude.ai/artifact/J4TzxKMWTqSz5Km636MRTL#artboard-RwMine-closed-1440-light), `RwMine-open`, `-empty`, `-drop`, `-dragc`, `-saving`, `-error`, `-limit`, `-tab`, `-blocked`, `-offline`, `-slow`, `-loading`; `-failc` and `-failw` are not followed (below) |
| `/account/poems/collections/<id>` | the line «Сборник · <count>» (FR-3); the flat list with handles; a poem held; sending; a refused move; a stale move, also one that leaves no poems (the alert alone); `offline` and slow: handles disabled, one notice above the buttons; `empty`: no heading, no list; `loading`: handle placeholders in the existing skeleton (FR-6) | `BoardRow`, `Alert`, `ConnectionNotice` (the page's own); new `CollectionPoemsOrder`: the board's drag pattern for one list | Claude Design: [`RwColl-normal`](https://claude.ai/artifact/J4TzxKMWTqSz5Km636MRTL#artboard-RwColl-normal-1440-light), `RwColl-drag`, `-saving`, `-error`, `-limit`, `-tab`, `-blocked`, `-offline`, `-slow`, `-empty`, `-tabempty`, `-loading` |
| `/authors/<id>` and `/authors/<id>/poems/<poemId>` for an admin | not chosen: the button; chosen: no button; added or already in the list: the message alone, with focus; not found, failed, a full list that can't be read, or a picked entry that is gone: the message with focus, and the button (FR-7, FR-8); `offline` and slow: `ConnectionNotice`, the button looks disabled and can hold focus (FR-8); a full list: the replacement dialog, next row | `AddToHomeButton` (changed), `Alert`, `Button` | Claude Design: [`RwAdmin-author`](https://claude.ai/artifact/J4TzxKMWTqSz5Km636MRTL#artboard-RwAdmin-author-1440-light), `RwAdmin-work` |
| The replacement dialog over those two pages, for an admin | nothing picked: «Заменить» disabled; picked; an entry with «не показывается на главной»; an author with no name: «Автор без имени»; `loading`: choices and buttons disabled, the dialog can't be closed; a failed call: danger `Alert` in the dialog, with focus; `offline` and slow: `ConnectionNotice`, «Заменить» disabled (FR-8) | `Dialog`, `Button`, `Alert`, `ConnectionNotice`; new `ReplaceHomeEntryDialog`: a choice among chosen entries, which `GroundChoiceDialog` with its fixed grounds can't show | described: the owner decided on 2027-01-02 to build it without a mockup, from the look of `GroundChoiceDialog` |

Values, all existing tokens:

| What | Value |
|---|---|
| collection title in the two lists | `text-lg`, `font-bold`, text face, `foreground`; `title-hover` on hover and focus |
| collection row | a 1 px `border` line above the first collection and below each one, its open list included; 10 px above and below the content, 10 px between its parts |
| count, total line | `text-sm`, `muted`; the count never wraps; from 640 px it stands before the arrow, below 640 px under the title |
| arrow button | 32 px circle like the drag handle, 20 px `ChevronDown`, `foreground`; on hover `surface` fill; focus ring `accent`; turned 180° when open, 150 ms, none under reduced motion |
| an empty collection | the arrow's 32 px stay free, so the counts line up |
| a title of two lines | the arrow, and from 640 px the count, stay on its first line |
| «Сборник · <count>» | `text-sm`, `muted`, 8 px under the title; while loading a bar of its height |
| a closed row's placeholder | bars for the handle, the title (40 to 60 % wide) and the count (104 × 14 px), a 32 px circle |
| replacement dialog | the card, radio, gaps and button row of `GroundChoiceDialog`; a poem's title or an author's name `text-sm font-medium`, the poem's author `text-sm`, `muted`; the mark is the pill of `/admin/home`, on a line of its own under them |
| epigraph | 14 px, italic, `muted`, right-aligned, at most 28em, as today |

Where the canvas differs and the owner decided against it or for a change of it (2027-01-02):

- **Changed:** at 320 px the canvas keeps the count beside the title and breaks words («Зимни/е»). The count goes under
  the title below 640 px.
- **Left as on the site:** no heading «Произведения» above the free poems of `/account/poems`; the button row of the
  collection's page stays below the list; lists of poems have no lines; a held item keeps today's look, with no tilt and
  no dashed gap; alerts, notices, buttons, drag handles and text sizes stay the project's own; the admin's messages stay
  an `Alert` of plain text; a failed read on `/account/poems` shows one alert and no lists, and on `/authors/<id>` the
  existing text; the rest of a wrapped line of a poem gets no indent.
- **Place of the total:** right above the lists, as FR-3 says; the canvas shows it under the page's heading because the
  parts between them are not drawn.

Not visible on a screen, so in no row: NFR-1, NFR-2, NFR-3.
