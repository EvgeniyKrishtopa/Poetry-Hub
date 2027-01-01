# Tasks

## 1. The poem's text block <!-- isolated -->

- [ ] 1.1 FR-1: make the poem variant of `MarkdownText` as wide as its content and never wider than its container
- [ ] 1.2 FR-1, NFR-5: style test for the block's width, the epigraph's right edge and the separator's centring
- [ ] 1.3 FR-1: check in a browser at 320 px and 1440 px: short lines, an epigraph wider than the lines, a line longer than the column, and «Просмотр» in the editor

## 2. Closed collections, counts and bold titles on the author page <!-- isolated -->

- [ ] 2.1 FR-3: the shared function that picks a Russian plural form, with unit tests for 0, 1, 3, 5, 11, 21 and 112
- [ ] 2.2 FR-3, NFR-6: the count and button texts in the `collections` messages module, the total's text in the `poems` one, with copy tests
- [ ] 2.3 FR-2, FR-3, FR-5, NFR-1, NFR-4: `PublicCollectionsSection` shows each collection as a closed row with the bold title, the count (under the title below 640 px), the lines of FR-5, and the native open-and-close button
- [ ] 2.4 FR-3: `AuthorPoemsTotal` in `poems`, placed by the author route above the two sections; absent with no poems or a failed read
- [ ] 2.5 FR-2, FR-3, FR-5, NFR-1, NFR-4: component tests: closed at first, opens and closes on its own, accessible name, title link outside the button, counts, the count under the title and the lines by their classes, total with free poems and with failed collections, no client module in the feature

## 3. Closed collections and counts on the author's board <!-- judgement-heavy -->

- [ ] 3.1 NFR-2: before any change to the board, run the check of 6.3 once and record which routes load the drag-and-drop library today; a public route already does → stop and ask the owner, it is a fault of its own
- [ ] 3.2 FR-6, NFR-3: move the board's hooks, `board-dnd-config.ts` and `board-drag-ids.ts` to `work-ordering/hooks/` with no change in behaviour; only import paths change in the tests
- [ ] 3.3 FR-4: `BoardLayout` in the model: places of a closed collection, no free list when the layout has none, a pointer drop on a closed row goes first; unit tests, existing ones extended
- [ ] 3.4 FR-3, NFR-6: the board's count, total and button texts in its messages module, with the copy test
- [ ] 3.5 FR-3, FR-4, FR-5, NFR-4, NFR-5: the collection row with the count (under the title below 640 px), the bold title, the button, and the lines of FR-5; the open ids in `SortableWorkBoard`; the total above the lists; the skeleton shows closed rows
- [ ] 3.6 FR-4: a closed row accepts a held poem and shows it alone under the title; the buttons do nothing while an item is held; focus goes to the collection's button after a stored drop, looked up inside the board and once per stored drop
- [ ] 3.7 FR-3, FR-4, FR-5, NFR-4: component tests: the bold title, the count under the title and the lines by their classes, the button while a poem is held, a board hidden and shown again keeps its open collections and does not move focus, with a stored drop and with an alert, closed at first, an empty collection without a button, a drop on a closed collection, a refused drop, a step through a closed collection with the keyboard, focus after the drop, also with the collection opened while the move is sending, and no focus jump when it is opened later, an opened collection emptied and filled again, counts during and after a move

## 4. Ordering on the collection's own page <!-- judgement-heavy -->

- [ ] 4.1 FR-6: `CollectionPoemsOrder` in `work-ordering`, exported from its public API, with the alert, the live region and no connection notice
- [ ] 4.2 FR-6, NFR-3: `CollectionPage` takes `renderPoems`; the route file passes the list; `CollectionPoemList` keeps the heading and the wrapper that stays in place, and shows the passed list instead of its own links
- [ ] 4.3 FR-6: the collection page's skeleton gets a bar for the line under the title and list rows with handle placeholders
- [ ] 4.4 NFR-3: the boundary test names the two route files and the two exports
- [ ] 4.5 FR-3, NFR-6: the line «Сборник · <count>» under the title of the collection's page, its text in the `collection-management` messages module, with the copy test and component tests for 0 and 5 poems
- [ ] 4.6 FR-6: component tests: a stored move, a refusal, a stale move, a stale move that leaves the collection empty, a collection deleted in another tab (404), an empty collection that renders no heading and no empty element, the ends of the list with the keyboard, disabled handles offline with one notice on the page, title links

## 5. The home page control <!-- judgement-heavy -->

- [ ] 5.1 FR-7: `AddToHomeControlContent` finds out whether the entry is chosen; a failed read counts as not chosen
- [ ] 5.2 FR-7: the button component hides the button for a chosen entry, keeps the message and moves focus to it, and clears it when the page is hidden; `already-in-list` refreshes the page without expiring the home tag
- [ ] 5.3 FR-7: tests: chosen poem and chosen author, not chosen, list unreadable, added and already in the list with focus on the message, the button back after the entry was removed, an answer that arrives while the page is hidden (no message on return, and the button works), limit reached keeps the button, a page hidden and shown again has no old message, nothing rendered for a chosen entry with no message, a guest and a non-admin cause no read of the list

## 6. Checks across the groups <!-- judgement-heavy -->

- [ ] 6.1 FR-1, FR-2, FR-3, FR-4, FR-5, FR-6, FR-7, NFR-4: update the recorded browser scenarios that read poems under a collection or press «Показать на главной»; in `public-collection-guest-reads` also Back and a reload, the keyboard steps, the fonts, and the row at 320 px; add three: the poem's text block on its page and in «Просмотр», a drop on a closed collection (with the row at 320 px), and ordering on the collection page
- [ ] 6.2 FR-3, FR-4, FR-6, NFR-4: check by hand in a browser with mouse, touch emulation and keyboard, in both themes, at 320 px and 1440 px, against every artboard of `ui-plan.md` except where that file lists a difference; no word of a short title is broken at 320 px; the empty collection's page has no extra gap; Back from a poem shows the collections as they were left
- [ ] 6.3 NFR-2: build, then check that no public route and no account route but those two loads the drag-and-drop library, and that every route keeps its render mode
- [ ] 6.4 FR-1, FR-2, FR-4, FR-5, NFR-5: refresh `docs/design-system.md` from the code (`MarkdownText`, the collection row, the bold title) and `docs/architecture.md` (the importers of `work-ordering`, its `hooks/` folder and `CollectionPoemsOrder`)
- [ ] 6.5 NFR-3, NFR-5, NFR-6: run typecheck, lint, coverage, build and knip
