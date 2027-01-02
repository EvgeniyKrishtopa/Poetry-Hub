# Test Plan

One row per acceptance criterion of `proposal.md`; rows marked "delta" cover scenarios only the spec deltas have.

| Requirement | Tests | Level |
|---|---|---|
| FR-1 short lines at 1440 px: epigraph's right edge and the separator's middle follow the widest line | `MarkdownText` style test for the rules; new scenario that measures the boxes on a poem page | end-to-end |
| FR-1 the same look in «Просмотр» | the same scenario opens the editor's preview and measures the same boxes | end-to-end |
| FR-1 a line longer than the column: full width, wrapped, no sideways scroll | the same scenario at 320 px | end-to-end |
| FR-1 delta: the epigraph is the widest line | the same scenario with a long epigraph | end-to-end |
| FR-2 both titles shown, no poem visible on open | `PublicCollectionsSection` component test | integration |
| FR-2 the button opens one collection, the arrow points up, the other stays closed | `PublicCollectionsSection` component test; `public-collection-guest-reads` scenario updated | end-to-end |
| FR-2 the second press closes it, the arrow points down | `PublicCollectionsSection` component test | integration |
| FR-2 the title opens the collection's page | `public-collection-guest-reads` scenario | end-to-end |
| FR-2 delta: Back from a poem keeps the collection open, a reload closes all | `public-collection-guest-reads` scenario | end-to-end |
| FR-3 counts of 1, 3, 5 and the total of 12 on the author page | `PublicCollectionsSection` and `AuthorPoemsTotal` component tests | integration |
| FR-3 counts of 1, 3, 5 and the total of 12 on the board | `SortableWorkBoard` component test | integration |
| FR-3 11 and 21 poems | plural helper tests (0, 1, 3, 5, 11, 21, 112) | unit |
| FR-3 an empty collection reads «0 произведений» | `SortableWorkBoard` component test | integration |
| FR-3 a move changes two counts and not the total | `SortableWorkBoard` component test, while held and after the drop | integration |
| FR-3 delta: no total with no poems or a failed poems read; the total stays when only the collections fail | `AuthorPoemsTotal` component test; `SortableWorkBoard` test for only empty collections | integration |
| FR-3 at 320 px the count is under the title, no word is broken, no sideways scroll, on the author page and the board | class tests of both rows; boxes measured at 320 px in `public-collection-guest-reads` and in the new drop-on-a-closed-collection scenario | end-to-end |
| FR-3 «Сборник · 5 произведений» and «Сборник · 0 произведений» on the collection's own page | `CollectionContent` component test | integration |
| FR-4 a drop on a closed collection: closed, new count, first when opened | layout model tests; `SortableWorkBoard` component test; new drop-on-a-closed-collection scenario | end-to-end |
| FR-4 a closed collection is one keyboard place | `board-places` tests; `SortableWorkBoard` keyboard test with both announcements | integration |
| FR-4 focus on the collection's button after the answer, also when it was opened meanwhile | focus repair hook test; `SortableWorkBoard` component test | integration |
| FR-4 an open collection dragged whole stays open with its poems | `SortableWorkBoard` component test | integration |
| FR-4 delta: closed at first, no button on an empty collection, a refused drop, the first poem of an empty collection, an opened collection emptied and filled again, the button while a poem is held | `SortableWorkBoard` component tests, one per case | integration |
| FR-4 delta: a kept board keeps its open collections and does not move focus | `SortableWorkBoard` test, hidden and shown again, with a stored drop and with an alert | integration |
| FR-5 bold Noto Sans title, Prata poem titles, on the author page and on the board | class tests of both rows; the computed fonts are read in `public-collection-guest-reads` | end-to-end |
| FR-5 lines above the first collection and below each one, none between poems | class tests of both lists | integration |
| FR-6 a move is shown at once and stays after a reload, on the public pages too | `CollectionPoemsOrder` component test; new ordering scenario on the collection page | end-to-end |
| FR-6 ArrowDown at the last place does nothing | `board-places` test with no free list; `CollectionPoemsOrder` keyboard test | integration |
| FR-6 unreachable database: old order, alert with focus | `CollectionPoemsOrder` component test | integration |
| FR-6 the collection deleted in another tab: 404 | `CollectionContent` test: a missing collection after a refresh calls not-found | integration |
| FR-6 offline: handles disabled, exactly one notice | `CollectionContent` test with the real list passed in | integration |
| FR-6 delta: a keyboard move with its announcement and focus, a poem gone, every poem gone | `CollectionPoemsOrder` component tests; `CollectionContent` test for the alert without heading and list | integration |
| FR-7 a chosen poem or author: no button | `AddToHomeControlContent` test; `admin-chooses-reorders-removes-home-entries` scenario updated | end-to-end |
| FR-7 added: message with focus, no button | `AddToHomeButton` component test; the same scenario | end-to-end |
| FR-7 chosen meanwhile: «Уже показано на главной.», no button | `AddToHomeButton` component test; `runHomeWrite` test: refresh, no tag expired | integration |
| FR-7 removed on `/admin/home`, back by link: the button, no old message | `AddToHomeButton` test, hidden and shown again, also with a late answer; the same scenario | end-to-end |
| FR-7 the home list can't be read: the button shows and works | `AddToHomeControlContent` test | integration |
| FR-7 delta: a guest and a non-admin cause no read of the list; a full list that can't be read keeps the button | `AddToHomeControlContent` and `AddToHomeButton` tests | integration |
| FR-8 a poem replaced in its place, the message with focus, no button, the home page shows it there | database test of the function for a poem; `admin-chooses-reorders-removes-home-entries` scenario updated | end-to-end |
| FR-8 an author replaced in place, the chosen poems unchanged | database test for an author; `AddToHomeButton` component test with an author | integration |
| FR-8 3 chosen: added at the end, no dialog | `AddToHomeButton` component test; the same scenario, which fills the list one by one | end-to-end |
| FR-8 «Отмена»: nothing written, closed, focus on the button | `AddToHomeButton` component test, with the corner button, Escape and a press outside too; the same scenario checks «Отмена» | end-to-end |
| FR-8 the picked entry removed meanwhile: closed, the stale message with focus, the button stays | database test (`stale`, nothing written); `AddToHomeButton` component test; `runHomeWrite` test: refresh, no tag expired | integration |
| FR-8 the new one chosen meanwhile: closed, «Уже показано на главной.» with focus, no button | database test (`already-in-list`); `AddToHomeButton` component test | integration |
| FR-8 the server can't be reached: open, the same pick, the message with focus | `AddToHomeButton` component test, also for an ended session and a refused right | integration |
| FR-8 a full list that can't be read: no dialog, the limit message | `runHomeWrite` test: `limit-reached` with null entries; `AddToHomeButton` component test | integration |
| FR-8 «Отмена» with a lost connection: focus on the button, a press does nothing | `AddToHomeButton` component test, offline and slow | integration |
| FR-8 left with Back and returned: the dialog is closed | `AddToHomeButton` test, hidden and shown again; `Dialog` test, hidden while closing is not allowed, with the timers run | integration |
| FR-8 an answer after the return: no message, no dialog, the button follows the list | `AddToHomeButton` test for an add and for a replacement, answered while hidden and after the return; a slowed replacement by hand in a browser (task 7.8) | end-to-end |
| FR-8 an author with no name: «Автор без имени» with the mark | `ReplaceHomeEntryDialog` component test, for an author and for a poem of such an author | integration |
| FR-8 a non-admin calls the replacement directly: refused, nothing changes | database test, also for a guest and an admin without the second factor | integration |
| FR-8 delta: the new one no longer public: closed, the not-found message with focus | database test for a deleted poem and for an author without a name; `AddToHomeButton` component test | integration |
| FR-8 delta: nothing picked at first, «Заменить» disabled; an entry not shown has its mark and can be picked | `ReplaceHomeEntryDialog` component test | integration |
| FR-8 delta: while the call runs the dialog can't be closed | `ReplaceHomeEntryDialog` component test | integration |
| FR-8 delta: two admins replace the same entry: one succeeds, 4 entries stay | database test: two calls in a row, the second answers `stale` | integration |
| FR-8 delta: the next request for `/` shows the replacement | `runHomeWrite` test: `replaced` expires the home tag; the same scenario opens `/` | end-to-end |
| NFR-1 no client module in the public collections feature | `collections` boundary test, already there, stays green | unit |
| NFR-2 no public route and no other account route loads the library | inspection of the build output, before the board changes (task 3.1) and at the end (task 6.3), results written in the PRs | end-to-end |
| NFR-3 exactly two importers of `work-ordering`, no import of `admin` | boundary tests of `work-ordering` and `admin` | unit |
| NFR-4 order of focus, name, state, Enter and Space | component tests for name and state on both lists; keyboard steps in `public-collection-guest-reads` | end-to-end |
| NFR-5 tokens only | existing token and style tests of the touched features | unit |
| NFR-6 copy matches the table | copy tests of `collections`, `poems`, `work-ordering`, `collection-management` and `admin` | unit |
