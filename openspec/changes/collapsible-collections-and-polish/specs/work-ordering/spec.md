# Spec Delta

## ADDED Requirements

### Requirement: Closed collections on the board (collapsible-collections-and-polish FR-4)
On `/account/poems` every collection SHALL be closed on each full load of the page: the board SHALL show its drag handle, its title, its number of poems, and, when it holds at least one poem, a button with an arrow at the right end of the row, and SHALL NOT show its poems. The button SHALL open and close the collection as on the author page (public-collections FR-2), with the same accessible name «Произведения сборника «<title>»», and SHALL stay usable while a move is sending and while the browser is offline. While an item is held, by mouse, touch or keyboard, pressing any collection's button SHALL do nothing. An empty collection SHALL have no button. A thin line SHALL stand above the first collection and below each one, its open list included, and no line between poems (collapsible-collections-and-polish FR-5). Only the button SHALL open or close a collection: a drag SHALL NOT, and neither SHALL losing the last poem. So a collection the author opened that becomes empty and then gets a poem, in the same drag or later, SHALL show that poem under its title as an open one, and an empty collection never opened since the page loaded SHALL be a closed one when it gets a poem. Returning within the site, by link or by Back or Forward, to a page the app still keeps SHALL show each collection as the author left it (owner, 2027-01-01), and SHALL NOT move focus, neither to an item moved earlier nor to an alert shown earlier. Where another requirement says that a collection on `/account/poems` lists a poem, or that a poem is under it, it means the collection's list as shown while the collection is open.

While a poem is held, a closed collection with poems SHALL accept it anywhere on its row; on entering, the collection SHALL be drawn as the target and SHALL show the held poem alone under its title. Dropped there, the poem SHALL become the collection's first poem, and the collection SHALL stay closed. Starting a drag SHALL NOT change the height of a closed collection with poems. A poem SHALL be taken out of a collection, or moved inside it, only while the collection is open, because its handle is shown only then.

#### Scenario: Closed at first
- **GIVEN** an author with the collection «Осень» holding «А», «Б» and the empty collection «Весна»
- **WHEN** they open `/account/poems`
- **THEN** «Осень» shows «2 произведения» and a button, «Весна» shows «0 произведений» and no button, and neither «А» nor «Б» is visible

#### Scenario: Drop on a closed collection
- **GIVEN** the free poem «Первый снег» and the closed collection «Осень» with «А», «Б»
- **WHEN** the author drags «Первый снег» onto «Осень»'s row and drops it
- **THEN** «Осень» stays closed and shows «3 произведения», and «Первый снег» is no longer among the free poems
- **AND** opening «Осень» shows «Первый снег», «А», «Б»

#### Scenario: The button while a poem is held
- **GIVEN** «Б» of the open collection «Осень» picked up with Space
- **WHEN** the author clicks «Осень»'s button
- **THEN** «Осень» stays open, «Б» is still held, and the arrows still move it

#### Scenario: A collection dragged open
- **GIVEN** the open collection «Осень» above the closed collection «Зима»
- **WHEN** the author drags «Осень» below «Зима»
- **THEN** «Осень» is still open with its poems in their order, and «Зима» is still closed

#### Scenario: A refused drop on a closed collection
- **GIVEN** the closed collection «Осень» and the free poems «В», «Г», and a database that can't be reached
- **WHEN** the author drops «Г» on «Осень»
- **THEN** «Г» is again the second free poem, «Осень» shows its old count and stays closed, and the alert of FR-6 has focus

#### Scenario: The first poem of an empty collection
- **GIVEN** the collection «Весна», empty since the page loaded
- **WHEN** the author drops «А» on it
- **THEN** «Весна» shows «1 произведение» and a button, and is closed

#### Scenario: An opened collection emptied and filled again
- **GIVEN** the open collection «Осень» holding only «А», and the free poem «Б»
- **WHEN** the author drags «А» to the free poems and then drops «Б» on «Осень»
- **THEN** «Осень» is open and lists «Б», its button's arrow points up, and focus is on «Б»'s handle

### Requirement: Counts on the board (collapsible-collections-and-polish FR-3)
On `/account/poems` each collection SHALL show the number of its poems with the right Russian word form («0 произведений», «1 произведение», «3 произведения», «5 произведений»), and above the lists the board SHALL show the line «Всего произведений: <n>», where n is the number of all the author's poems, those in collections and the free ones together. The counts SHALL always match the lists as the board shows them, a held poem included, so a move changes the counts of the two lists and never the total. On a screen narrower than 640 px the count SHALL stand under the collection's title instead of beside it, with the button still at the right end of the title's first line. With no poems the line SHALL NOT be shown.

#### Scenario: Counts and total
- **GIVEN** an author with collections of 1, 3, and 5 poems and 3 free poems
- **WHEN** they open `/account/poems`
- **THEN** the counts read «1 произведение», «3 произведения», «5 произведений», and «Всего произведений: 12» stands above the lists

#### Scenario: A move changes the counts
- **GIVEN** «Осень» with «3 произведения» and «Зима» with «1 произведение»
- **WHEN** the author moves a poem from «Осень» to «Зима»
- **THEN** both read «2 произведения», and the total is unchanged

#### Scenario: Narrow screen
- **GIVEN** the collection «Зимние тетради» of 5 poems
- **WHEN** the author opens `/account/poems` at 320 px
- **THEN** «5 произведений» stands under «Зимние тетради», no word of the title is broken, and the page does not scroll sideways

#### Scenario: Only empty collections
- **GIVEN** an author with one empty collection and no poems
- **WHEN** they open `/account/poems`
- **THEN** the collection shows «0 произведений» and no «Всего произведений» line exists

### Requirement: Order a collection's poems on its own page (collapsible-collections-and-polish FR-6)
On `/account/poems/collections/<collectionId>` each poem of the collection SHALL have a drag handle, and the author SHALL be able to move a poem to another place in that list by mouse, by touch, and with the keyboard. The handles' names, the keys, the instructions, the announcements, the saving at once, the return of the item and the alerts after a refusal, the answer to a move made stale by another tab, the session-expired redirect, the blocked-account message, and the limit of 30 moves per minute SHALL be those of `/account/poems` (FR-6, FR-7, FR-11, NFR-2, admin-moderation FR-18); the limit SHALL be one for both pages together. The alert SHALL stand between the heading «Произведения» and the list. When a stale move finds that the collection holds no poem any more, the heading and the list SHALL go away (collection-management FR-6) and the alert SHALL still be shown in their place, with focus. Only the places of this list SHALL exist: a poem SHALL NOT leave the collection on this page, and ArrowUp at the first place and ArrowDown at the last one SHALL do nothing. The list SHALL keep the look it has today (a flat list with no indent and no side line, titles in the same size and spacing), with the handle before each title. Each title SHALL stay a link to the poem's page. While the browser reports no connection or a slow one, every handle SHALL be disabled and the list SHALL add no connection notice of its own, because the page already shows one (collection-management FR-14).

#### Scenario: Move a poem
- **GIVEN** the collection «Осень» with «А», «Б», «В» and its page open
- **WHEN** the author drags «В» above «А»
- **THEN** the list is «В», «А», «Б» at once, with no message
- **AND** after a reload the page, `/account/poems`, and the public pages show the same order

#### Scenario: Keyboard at the end of the list
- **GIVEN** «В» at the last place, picked up with Space
- **WHEN** the author presses ArrowDown
- **THEN** nothing moves and nothing is announced

#### Scenario: Keyboard move
- **GIVEN** focus on «В»'s handle
- **WHEN** the author presses Space, ArrowUp, Space
- **THEN** the list is «А», «В», «Б», ««В» — позиция 2 из 3.» has been announced, and focus is on «В»'s handle

#### Scenario: The server refuses
- **GIVEN** the database can't be reached
- **WHEN** the author drops «В» above «А»
- **THEN** «А», «Б», «В» is shown again, and «Не удалось сохранить порядок. Попробуйте ещё раз.» is shown above the list and has focus

#### Scenario: The poem left in another tab
- **GIVEN** «В» was moved to another collection in a second tab
- **WHEN** the author drops «В» above «А»
- **THEN** nothing is stored, the list is «А», «Б», and «Список изменился в другой вкладке. Мы обновили его — попробуйте ещё раз.» has focus

#### Scenario: The collection was deleted in another tab
- **GIVEN** «Осень» was deleted in a second tab
- **WHEN** the author drops «В» above «А» in the first one
- **THEN** nothing is stored and the 404 page is shown, as for any collection that no longer exists (collection-management FR-6)

#### Scenario: Every poem left in another tab
- **GIVEN** every poem of «Осень» was taken out of it in a second tab
- **WHEN** the author drops «В» above «А» in the first one
- **THEN** nothing is stored, no «Произведения» heading and no list are shown, and «Список изменился в другой вкладке. Мы обновили его — попробуйте ещё раз.» is shown in their place and has focus

#### Scenario: Offline
- **GIVEN** the collection page is open
- **WHEN** the browser goes offline
- **THEN** every handle is disabled and exactly one offline notice is on the page

## MODIFIED Requirements

### Requirement: Reorder poems inside a collection (FR-2)
On `/account/poems`, an author SHALL be able to drag a poem listed under an open collection (collapsible-collections-and-polish FR-4) to another place among the poems of the same collection. When the drop ends, the poem SHALL stand at the place where it was dropped, every other poem of that collection SHALL keep its relative order, and the order SHALL be stored (FR-6).

#### Scenario: Move a poem up inside a collection
- **GIVEN** the open collection «Осенний цикл» with «А», «Б», «В» in that order
- **WHEN** the author drags «В» above «А» and drops it
- **THEN** the collection lists «В», «А», «Б»
- **AND** after a reload of `/account/poems` and of `/authors/<id>` the order is still «В», «А», «Б»

#### Scenario: Dropped on its own place
- **GIVEN** the collection above
- **WHEN** the author drags «Б» and drops it where it already was
- **THEN** the order is unchanged and nothing is stored

### Requirement: Move a poem from one collection to another (FR-3)
An author SHALL be able to drag a poem listed under one open collection and drop it among the poems of another open collection of theirs, onto a closed collection, or onto the empty area of an empty one. When the drop ends, the poem SHALL belong to the target collection only (never to both, never to none), stand at the place where it was dropped (the first one in a closed collection, collapsible-collections-and-polish FR-4), and every other poem of both collections SHALL keep its relative order. Both lists SHALL be stored by one write, all or nothing (NFR-1).

#### Scenario: Move into the middle of another collection
- **GIVEN** the open collections «Осень» with «А», «Б» and «Зима» with «В», «Г»
- **WHEN** the author drags «А» between «В» and «Г» and drops it
- **THEN** «Осень» lists «Б» and «Зима» lists «В», «А», «Г»

#### Scenario: Move into an empty collection
- **GIVEN** the empty collection «Весна» and the open collection «Осень» with «А»
- **WHEN** the author drags «А» onto «Весна»'s empty area and drops it
- **THEN** «Весна» holds «А», listed once it is opened, and «Осень» holds no poem
- **AND** a guest opening `/authors/<id>` now sees «Весна» and no longer sees «Осень» (public-collections FR-1)

#### Scenario: The last poem leaves a collection
- **GIVEN** the open collection «Осень» holding only «А»
- **WHEN** the author drags «А» into «Зима»
- **THEN** «Осень» stays on the author's own page as an empty collection showing its handle, its title, and «0 произведений» only

### Requirement: Move a poem between the free poems and a collection (FR-4)
An author SHALL be able to drag a free poem into an open collection, at the place where it is dropped, or onto a closed one, where it goes first (collapsible-collections-and-polish FR-4), and to drag a poem out of an open collection into the free poems, at the place where it is dropped; and to drag a free poem to another place among the free poems. The free poems' drop area SHALL be available while a poem is being dragged even when the author has no free poem, and SHALL NOT be shown while a collection is being dragged (a collection never lands among the poems). The same rules as in FR-3 apply: one membership, other items keep their relative order, one all-or-nothing write.

#### Scenario: Free poem into a collection
- **GIVEN** the free poem «Первый снег» and the open collection «Осень» with «А», «Б»
- **WHEN** the author drags «Первый снег» between «А» and «Б»
- **THEN** «Осень» lists «А», «Первый снег», «Б» and «Первый снег» is no longer among the free poems

#### Scenario: Poem out of a collection
- **GIVEN** the open collection «Осень» with «А», «Б» and the free poems «В», «Г»
- **WHEN** the author drags «А» between «В» and «Г»
- **THEN** the free poems are «В», «А», «Г» and «Осень» lists «Б»

#### Scenario: Out of a collection when no free poem exists
- **GIVEN** every poem of the author is in a collection
- **WHEN** the author opens a collection and starts dragging one of its poems
- **THEN** an empty free-poems drop area with the text «Перетащите сюда произведение, чтобы оно не входило ни в один сборник.» appears, and dropping the poem on it makes the poem free

#### Scenario: Reorder the free poems
- **GIVEN** the free poems «А», «Б», «В»
- **WHEN** the author drags «В» above «А»
- **THEN** the free poems are «В», «А», «Б»

### Requirement: Keyboard, touch, and screen reader operation (FR-7)
Every move of FR-2 to FR-5 SHALL be possible with the keyboard alone and by touch, not only with a mouse. Each collection and each poem on the board SHALL have a drag handle that is a button; the handle's accessible name SHALL be «Переместить сборник «<title>»» or «Переместить произведение «<title>»». With the keyboard, Space on a focused handle SHALL pick the item up, the arrow keys SHALL move it between places (including into and out of collections for a poem). The mapping is ours, not a library's (user decision, 2026-11-11, after the group 5 spike showed that `@hello-pangea/dnd` reaches no neighbouring list from stacked lists): ArrowUp and ArrowDown SHALL step a poem to the previous or next place on the board in reading order — the places are the slots of each open collection's poem list (an empty collection has one slot, and so does a closed one: its first place) followed by the slots of the free poems (an empty free list has one slot too, so a poem can be taken out of a collection to the free poems when none exist) — crossing from one list into the next at its end, and SHALL step a collection to the previous or next place among the collections; ArrowLeft and ArrowRight SHALL do nothing, and so SHALL ArrowUp at the first place and ArrowDown at the last place of the board (the item stays, nothing is announced, nothing wraps around). Space is the only key that picks up and drops (Enter SHALL do neither; the keyboard sensor's codes are set to say so). Space SHALL drop it, and Escape SHALL cancel and return it to its old place. The instructions «Нажмите пробел, чтобы взять. Стрелками выберите место. Пробел — положить, Escape — отменить.» SHALL be available to a screen reader when a handle is focused. Each pick-up, move, drop, and cancel SHALL be announced in a polite live region, for a drag by mouse, by touch, and by keyboard alike (a move is announced on every change of place); the «помещено в …» phrases SHALL be used only when a poem's list changes compared with the previous step (the pick-up is the first step, so the list it was taken from is the starting one; a further move inside the new list, and the drop itself, are not a change), and a move or drop inside the same list, and every collection move (the position among the collections), SHALL use the «— позиция <n> из <total>» phrase: «Взято: «<title>».», ««<title>» — позиция <n> из <total>.», ««<title>» помещено в сборник «<collection>», позиция <n> из <total>.», ««<title>» помещено в свободные, позиция <n> из <total>.», ««<title>» возвращено на прежнее место.». After a drop that is stored and after a cancel, focus SHALL be on the moved item's handle, or, when a stored drop put a poem into a collection that was closed at the drop, on that collection's button, even if the author opened the collection while the move was sending; the same button takes focus when the collection was open at the drop and was closed while the move was sending; after a refused or failed move FR-6's alert keeps focus, and after a stale move FR-11's alert does (the moved item may no longer exist). A touch drag SHALL NOT start by a simple scroll of the page; it SHALL start from the handle.

#### Scenario: Move with the keyboard
- **GIVEN** the open collection «Осень» with «А», «Б», «В» and focus on «В»'s handle
- **WHEN** the author presses Space, ArrowUp, ArrowUp, Space
- **THEN** the collection lists «В», «А», «Б», the live region has announced «Взято: «В».» and the new position, and focus is on «В»'s handle

#### Scenario: Cancel
- **GIVEN** «В» picked up with the keyboard and moved one place up
- **WHEN** the author presses Escape
- **THEN** «В» is back at its old place, nothing is stored, and ««В» возвращено на прежнее место.» is announced

#### Scenario: Keyboard move between collections
- **GIVEN** the open collections «Осень» with «А» and «Зима» with «Б»
- **WHEN** the author picks up «А» with Space, presses ArrowDown until «А» is in «Зима», and drops it with Space
- **THEN** «Зима» lists «А» and «Б» in the place chosen, and «А» is no longer in «Осень»

#### Scenario: Keyboard move into an empty collection
- **GIVEN** the open collection «Осень» with «А» and below it the collection «Пустой», empty since the page loaded
- **WHEN** the author picks up «А» with Space, presses ArrowDown until the announcement says «помещено в сборник «Пустой»», and drops it with Space
- **THEN** «Пустой» holds «А» and is closed, «Осень» is empty, and focus is on «Пустой»'s button

#### Scenario: Keyboard move through a closed collection
- **GIVEN** the open collection «Осень» with «А», then the closed collection «Зима» with «Б», «В», then the free poem «Г»
- **WHEN** the author picks up «А» and presses ArrowDown twice
- **THEN** the first step announces ««А» помещено в сборник «Зима», позиция 1 из 3.» and the second ««А» помещено в свободные, позиция 1 из 2.»

#### Scenario: Scroll on touch
- **GIVEN** a touch screen
- **WHEN** the author scrolls the page by swiping on a poem's title
- **THEN** the page scrolls and no drag starts

### Requirement: Module boundaries (NFR-3)
Ordering SHALL live in its own feature `work-ordering`, imported only through its public API by the route files of `/account/poems` and `/account/poems/collections/[collectionId]`. `work-ordering` SHALL NOT import `poem-management` or `collection-management`, and neither of them SHALL import it or each other. `work-ordering` MAY import the public APIs of `auth` and `authors` and `shared/`, as its siblings do. The route files SHALL compose the existing pages' parts with the board and with the collection's list without any feature importing another's internals; a rule that a feature repeats (a free poem, the order) SHALL be repeated in its own module, not extracted into `shared/` (project rule; `docs/deferred.md` public-collections 7.2).

#### Scenario: Boundary test
- **GIVEN** the repository
- **WHEN** the boundary tests run
- **THEN** none of the three features imports another's source, and only those two route files import `work-ordering`

### Requirement: Accessible board (NFR-4)
Each list on the board SHALL be a list; the collections SHALL be list items of one list with the poems in a nested list; drag handles SHALL be buttons with the names of FR-7 and a visible focus ring; the alerts SHALL use `role="alert"` and the connection notice `role="status"`; the live region of FR-7 SHALL be polite (`aria-live="polite"`, the board's own region; the drag library's built-in live region SHALL announce nothing, so the text is read once). Dragging SHALL NOT be the only way to reach a title link: each title SHALL stay a link to its page.

#### Scenario: Structure
- **GIVEN** an author with two collections holding poems
- **WHEN** `/account/poems` renders and the author opens both
- **THEN** the collections are `li` of one `ul`, each collection's poems are `li` of a nested `ul`, and each handle and each open-and-close control is a `button` with its accessible name

### Requirement: Build and loading (NFR-8)
`npm run build` SHALL succeed with no Supabase or Contentful environment variables, and `/account/poems` SHALL keep its render mode. `/account/poems/collections/[collectionId]` SHALL keep its render mode too. The dragging code of `work-ordering` SHALL load only on those two pages. The drag-and-drop library SHALL be in the client bundle of no public route and of no other account route; the admin pages `/admin` (violation-review) and `/admin/home` (home-curation FR-9) use it too.

#### Scenario: Build without env
- **GIVEN** no environment variables
- **WHEN** `npm run build` runs
- **THEN** it succeeds and the route list marks `/account/poems` and `/account/poems/collections/[collectionId]` as before

#### Scenario: Other routes unaffected
- **GIVEN** the build output
- **WHEN** the client chunks of `/authors/[id]` and `/account/poems/collections/[collectionId]/edit` are inspected
- **THEN** none contains the drag-and-drop library
