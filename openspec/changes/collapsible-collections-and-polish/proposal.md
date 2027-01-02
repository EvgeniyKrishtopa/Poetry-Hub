# Proposal

## Why

The owner went over the live site and listed six small defects and wishes: the epigraph and the «* * *» separator fly
away from the poem, long collections push the page down, nothing says how many poems there are, collection titles look
like poem titles, poems cannot be reordered on a collection's own page, and the admin is offered «Показать на главной»
for something that is already there.

## What Changes

- A poem's text block is as wide as the poem itself, so the epigraph ends at the poem's right edge and «* * *» stands
  in the poem's middle.
- Every collection in the two lists of collections (the public author page and the author's «Мои произведения») is
  shown closed, with an arrow on the right that opens and closes its poems.
- Each collection in those lists and on its own page in the account shows how many poems it holds, and a line above the
  lists shows the author's total.
- Collection titles in those lists are bold.
- On `/account/poems` a poem can be dropped on a closed collection without opening it.
- The author can drag poems into order on the collection's own page `/account/poems/collections/<id>`.
- An admin no longer sees «Показать на главной» for a poem or an author already chosen for the home page.
- When 4 poems (or 4 authors) are chosen already, an admin can put a new one in place of a chosen one right from its
  page, without `/admin/home`.

Owner's decisions, 2027-01-01, the first two made on a live comparison page: the epigraph and the separator follow the
poem's width (not the left edge); bold titles use Noto Sans, because Prata has no bold weight; collections are closed
in both lists; the total counts all of the author's poems, free ones included; dragging goes on the collection's page,
not on «Редактирование сборника».

Owner's decisions, 2027-01-02, for FR-8: the replacement works for poems and for authors; the admin picks which entry
goes, and the new one takes its place; the dialog is built from the site's own choice dialog, with no mockup; a failure
message in the dialog takes focus; focus returns to the button offline too; an answer that comes after the admin left
the page shows nothing, even if they are back; an author with no name reads «Автор без имени».

## Mockups

Approved Claude Design canvas (owner, 2027-01-02): https://claude.ai/artifact/J4TzxKMWTqSz5Km636MRTL#page-98f9ef582ff7. Each state is drawn in
light and dark at 1440 px and 320 px. Where the canvas and this change differ, the owner's decisions of 2027-01-02
count; `ui-plan.md` lists them.

| Screen | Canvas page | Artboards |
| --- | --- | --- |
| Poem page: short lines, a wide epigraph, a long line (FR-1) | «Произведение и просмотр» | `RwWork-*` |
| The editor's «Просмотр», the same three (FR-1) | «Произведение и просмотр» | `RwPrev-*` |
| `/authors/<id>`: closed, open, hover and focus, no poems, collections unavailable (FR-2, FR-3, FR-5) | «Страница автора: сборники» | `RwAuthor-*` |
| `/account/poems`: 15 states (FR-3, FR-4, FR-5) | «Ваши произведения» | `RwMine-*` |
| `/account/poems/collections/<id>`: 12 states (FR-3, FR-6) | «Сборник в кабинете» | `RwColl-*` |
| «Показать на главной» on an author and on a poem (FR-7) | «Админ: показать на главной» | `RwAdmin-*` |

## Requirements

### FR-1: The epigraph and the separator keep to the poem's width

A poem's text block is as wide as its widest line, the epigraph included, and never wider than the column. Inside it
the epigraph is right-aligned and ends at the block's right edge, and «* * *» is centred in the block. The same holds
in the editor's «Просмотр».

- **Given** a poem whose lines are much shorter than the column, with an epigraph and a «* * *» line, **When** its page
  renders at 1440 px, **Then** the epigraph's right edge is the right edge of the widest line, and the middle of
  «* * *» is the middle of the widest line.
- **Given** the same text in the editor, **When** the author opens «Просмотр», **Then** it looks the same.
- **Given** a poem with a line longer than the column, **When** its page renders, **Then** the block is as wide as the
  column, the line wraps, and nothing scrolls sideways.

### FR-2: Collections are closed on the author page

On `/authors/<id>` every collection is shown closed: its title, its count and an arrow button on the right, without its
poems. Pressing the button opens the list of poems and turns the arrow; pressing it again closes the list. The title
stays a link to the collection's page. Each collection opens and closes on its own.
A full load starts with every collection closed; coming back within the site shows them as they were left.

- **Given** an author with two visible collections, **When** a guest opens the page, **Then** both titles are shown and
  no poem of a collection is visible.
- **Given** the closed collection «Весна», **When** the guest presses its button, **Then** its poems appear under it,
  the arrow points up, and the other collection stays closed.
- **Given** the open collection «Весна», **When** the guest presses the button again, **Then** its poems are hidden and
  the arrow points down.
- **Given** a closed collection, **When** the guest activates its title, **Then** the collection's page opens.

### FR-3: Counts

Each collection in the two lists shows its number of poems with the right Russian word form («1 произведение»,
«3 произведения», «5 произведений»). Above the lists the line «Всего произведений: <n>» shows the number of all the
author's poems, in collections and free. With no poems the line is absent.
On a screen narrower than 640 px the count stands under the title, so a short title is not broken inside a word.
The collection's own page `/account/poems/collections/<id>` shows «Сборник · <count>» under its title.

- **Given** collections of 1, 3 and 5 poems and 3 free poems, **When** the author page or `/account/poems` renders,
  **Then** the counts read «1 произведение», «3 произведения», «5 произведений» and the line reads
  «Всего произведений: 12».
- **Given** a collection of 11 and one of 21 poems, **When** the list renders, **Then** the counts read
  «11 произведений» and «21 произведение».
- **Given** an empty collection on `/account/poems`, **When** the page renders, **Then** its count reads
  «0 произведений».
- **Given** a poem dropped into another collection on `/account/poems`, **When** the board shows it there, **Then** both
  counts have changed and the total has not.
- **Given** the collection «Зимние тетради» of 5 poems, **When** the author page or `/account/poems` renders at 320 px,
  **Then** «5 произведений» stands under the title, the button is at the right end of the title's first line, and no word
  of the title is broken.
- **Given** a collection of 5 poems and an empty one, **When** the author opens their own pages in the account, **Then**
  «Сборник · 5 произведений» and «Сборник · 0 произведений» stand under the titles.

### FR-4: Collections are closed on the author's board, and dragging works with them

On `/account/poems` every collection starts closed, with the same button. A poem can be dropped on a closed collection:
it becomes the first poem there and the collection stays closed. Taking a poem out of a collection, or reordering inside
it, needs it open. An empty collection has no button, because there is nothing to open.
Only the button opens or closes: a collection the author opened stays open even if it was empty for a while.

- **Given** the free poem «Первый снег» and the closed collection «Осень» with «А», «Б», **When** the author drops
  «Первый снег» on «Осень», **Then** «Осень» stays closed, its count reads «3 произведения», and opening it shows
  «Первый снег», «А», «Б».
- **Given** a poem held with the keyboard, **When** the arrows reach a closed collection, **Then** it is one place, the
  first one in it, and the next step leaves it.
- **Given** a poem dropped into a closed collection and stored, **When** the answer arrives, **Then** focus is on that
  collection's button, even if the author opened the collection while the move was sending.
- **Given** an open collection, **When** the author drags the whole collection, **Then** it keeps its poems and stays
  open.

### FR-5: Collection titles are bold in the lists

In the two lists of collections the title is set in Noto Sans, bold. As a page heading it stays in Prata.
A thin line stands above the first collection and below each one, an open one's poems included (owner, 2027-01-02).

- **Given** an author page with a collection, **When** it renders, **Then** the collection's title is bold Noto Sans and
  its poems' titles are Prata.
- **Given** two collections, the first one open, **When** either list renders, **Then** a line stands above the first
  collection, below its last poem, and below the second collection, and no line stands between poems.

### FR-6: Reorder poems on the collection's own page

On `/account/poems/collections/<id>` each poem has a drag handle, and the author can put the poems in order by mouse,
touch or keyboard, with the saving, the messages and the limit of the board on `/account/poems`. A poem cannot leave the
collection there.

- **Given** the collection page with «А», «Б», «В», **When** the author drags «В» above «А», **Then** the page lists
  «В», «А», «Б», and so do the public collection page and the author page after a reload.
- **Given** «В» picked up with Space at the last place, **When** the author presses ArrowDown, **Then** nothing moves.
- **Given** the database can't be reached, **When** the author drops a poem in a new place, **Then** the old order
  returns and «Не удалось сохранить порядок. Попробуйте ещё раз.» is shown above the list and has focus.
- **Given** the collection was deleted in another tab, **When** the author drops a poem, **Then** the 404 page is shown.
- **Given** the browser is offline, **When** the page is open, **Then** every handle is disabled and exactly one offline
  notice is shown, the existing one above the buttons.

### FR-7: No «Показать на главной» for what is already there

An admin does not see the control on the page of a poem or an author that is already in its home list. After a
successful press the button goes away and the success message stays.

- **Given** a chosen poem, **When** an admin opens its page, **Then** no «Показать на главной» button is rendered.
- **Given** a poem that isn't chosen, **When** the admin presses the button, **Then** «Показано на главной.» is shown,
  has focus, and the button is gone.
- **Given** a page opened before another admin chose the same poem, **When** the admin presses the button, **Then**
  «Уже показано на главной.» is shown and the button is gone.
- **Given** a poem added from its page and then removed on `/admin/home`, **When** the admin returns to the page by link,
  **Then** the button is shown and the old message is not.
- **Given** the home list can't be read, **When** an admin opens a poem page, **Then** the button is shown and works.

### FR-8: Replace a chosen entry from the page

When the admin presses «Показать на главной» and the list already holds 4 entries, a dialog lists the chosen poems (or
authors) in their order, a poem with its author's name, an author with no name as «Автор без имени», and an entry the
home page does not show with the mark «не показывается на главной». Nothing is selected at first and «Заменить» is disabled until an entry is picked.
«Заменить» puts the new entry exactly in the place of the picked one, which leaves the home page; the other three keep
their places. Then the dialog closes and the page looks as after an add (FR-7). «Отмена», the corner button, Escape or
a press outside the dialog write nothing and return focus to «Показать на главной», which stays focusable while it is
disabled offline or on a slow connection.

- **Given** the chosen poems «А», «Б», «В», «Г», **When** the admin presses the button on the page of «Д», picks «Б» and
  presses «Заменить», **Then** the home page shows «А», «Д», «В», «Г» on the next request, «Показано на главной.» is
  shown with focus, and the button is gone.
- **Given** 4 chosen authors, **When** the admin does the same on the page of a fifth author, **Then** that author takes
  the picked one's place, and the chosen poems do not change.
- **Given** 3 chosen poems, **When** the admin presses the button, **Then** the poem is added at the end, with no dialog.
- **Given** the open dialog, **When** the admin presses «Отмена», **Then** nothing is written, the dialog closes, and
  focus is on «Показать на главной».
- **Given** the picked entry was removed meanwhile in another tab, **When** the admin presses «Заменить», **Then**
  nothing is written, the dialog closes, «Список изменился в другой вкладке. Мы обновили его — попробуйте ещё раз.» is
  shown with focus, and the button stays.
- **Given** the new poem was chosen meanwhile in another tab, **When** the admin presses «Заменить», **Then** nothing is
  written, the dialog closes, «Уже показано на главной.» is shown with focus, and the button is gone.
- **Given** the server can't be reached, **When** the admin presses «Заменить», **Then** the dialog stays open with the
  same entry picked, and «Не удалось сохранить. Попробуйте ещё раз.» is shown in it and has focus.
- **Given** a full list that can't be read, **When** the admin presses the button, **Then** no dialog opens and the
  message of today is shown: the limit is reached, remove one on `/admin/home`.
- **Given** the open dialog and a lost connection, **When** the admin presses «Отмена», **Then** focus is on
  «Показать на главной», and pressing it does nothing until the connection is back.
- **Given** the open dialog, **When** the admin leaves the page with Back and returns, **Then** the dialog is closed.
- **Given** a replacement still being sent, **When** the admin leaves the page, returns, and only then the answer
  arrives, **Then** no message and no dialog is shown, and the button is there only if the poem isn't chosen.
- **Given** a chosen author who has erased both names, **When** the dialog opens, **Then** they are listed as
  «Автор без имени» with the mark «не показывается на главной».
- **Given** a signed-in reader who is not an admin, **When** the browser calls the replacement directly, **Then** it is
  refused and nothing changes.

### NFR-1: The public lists need no client code

Opening and closing on the author page is the browser's own, and the public collections feature still holds no client
module.

- **Given** the change is complete, **When** `src/features/collections/` is searched for `"use client"`, **Then** there
  are no matches.

### NFR-2: The dragging code stays off the public pages

`work-ordering`'s dragging code loads on `/account/poems` and `/account/poems/collections/[collectionId]` only. The
drag-and-drop library itself is also used by the admin pages `/admin` and `/admin/home`, as today, and by no other page.

- **Given** the build output, **When** the client chunks are inspected, **Then** no public route and no other account
  route loads the drag-and-drop library.

### NFR-3: Module boundaries hold

`work-ordering` is imported by the route files of those two pages only, and `collection-management` and `work-ordering`
do not import each other. `collections`, `poems`, `authors` and `home` do not import `admin`.

- **Given** the repository, **When** the boundary tests run, **Then** they pass with exactly those two importers.

### NFR-4: Accessible open and close buttons

The button is reached by keyboard, works with Enter and Space, has the accessible name
«Произведения сборника «<title>»», tells a screen reader whether the list is open, and shows the focus ring. The turn of
the arrow respects reduced motion.

- **Given** a guest using only the keyboard, **When** they tab through a closed collection, **Then** focus goes to the
  title, then to the button, then to the next collection's title; with the collection open, its poems come after the
  button.

### NFR-5: Design tokens only

- **Given** the changed components, **When** the style checks run, **Then** they find no raw colour, no font family name
  and no arbitrary value.

### NFR-6: UI copy verbatim

| Where | Text |
| --- | --- |
| count, one | «<n> произведение» |
| count, few | «<n> произведения» |
| count, many | «<n> произведений» |
| total line | «Всего произведений: <n>» |
| button's accessible name | «Произведения сборника «<title>»» |
| line under the title on the collection's own page in the account | «Сборник · <count>» |
| replacement dialog, title, poem | «Заменить произведение на главной» |
| replacement dialog, title, author | «Заменить автора на главной» |
| replacement dialog, description, poem | «На главной уже 4 произведения. Выберите, какое убрать: новое встанет на его место.» |
| replacement dialog, description, author | «На главной уже 4 автора. Выберите, кого убрать: новый автор встанет на его место.» |
| replacement dialog, name of the choice | «Произведения на главной», «Авторы на главной» |
| replacement dialog, an author with no name | «Автор без имени» |
| replacement dialog, buttons | «Заменить», «Отмена», the corner button «Закрыть» |

- **Given** the features' messages modules, **When** they are compared with this table, **Then** every text matches
  character for character.

## Out of Scope

- Remembering which collections a reader opened after a reload, in another tab, or on a page the app no longer keeps.
- Counts on the public collection page and on the home page.
- «Открыть все» and «Закрыть все».
- Dragging on «Редактирование сборника» and on «Произведения сборника» (the checklist stays newest first).
- Any database change but the one function of FR-8.
- Replacing while the list still has a free place, and choosing another place for the new entry: `/admin/home` orders.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `author-poems`: the epigraph and the separator keep to the poem's width; the total line on the author page
- `public-collections`: collections are closed, with a count and a bold title
- `work-ordering`: closed collections on the board, counts, and ordering on the collection's page
- `poem-management`: the contents of `/account/poems`: closed collections, counts, the total line
- `collection-management`: the collection page shows its number of poems, and its poem list can be reordered
- `home-curation`: the control is hidden for what is already chosen; a full list offers a replacement
- `visual-identity`: collection titles in lists are bold Noto Sans

## Impact

- Code: `src/shared/ui/MarkdownText`, `src/shared/ui/Dialog` (shared by every dialog of the site; only a dialog on a
  hidden page behaves differently), a plural-form helper in `src/shared/lib`, `src/features/poems`,
  `src/features/collections`, `src/features/work-ordering`, `src/features/collection-management`, `src/features/admin`,
  and the route files `/authors/[id]` and `/account/poems/collections/[collectionId]`.
- Recorded browser scenarios that read poems under a collection must open it first, and the one that fills the home list
  (`admin-chooses-reorders-removes-home-entries`) meets the dialog of FR-8 where it expects the limit message.
- One migration with one new function for FR-8. It reaches the hosted database before the change reaches `main`.
- No new package, no environment variable.
