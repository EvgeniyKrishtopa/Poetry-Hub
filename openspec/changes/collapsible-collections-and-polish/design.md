# Design

## Context

See `proposal.md` for the why. What matters here:

- `MarkdownText` (`variant="poem"`) is a block as wide as the 896 px column; `.epigraph` is pushed to its right edge and
  `.separator` is centred in it. `PoemView` and the editor's preview share it.
- The public section (`PublicCollectionsSection`) is a Server Component in a feature that must hold no client module
  (public-collections NFR-4). The owner's board (`work-ordering`) is a client tree on `@dnd-kit`, with its rules in pure
  functions under `model/`.
- A poem's handle exists only while its list is rendered, and the board's keyboard places are computed from the
  arrangement alone, so the model has to learn which collections are closed.
- The collection page (`collection-management`) already reads its poems in the author's order and shows a static list.
- `AddToHomeControlContent` checks the admin right on the server and renders a client button.

## Goals / Non-Goals

Goals: no new package; one migration and one server action, both for FR-8 only (D9); the public pages gain no client
JavaScript for a guest.

Non-goals: a shared "collapsible" component for both lists (D3), animation of the list itself, a remembered open state.

## Decisions

### D1. The poem's text block shrinks to its content

`.poem` gets `width: fit-content` with `max-width: 100%`. The epigraph's auto left margin and the separator's centring
then work inside the poem's own width, with no change to the two rules. Long lines still wrap, because `fit-content`
never exceeds the column.

Rejected: a fixed narrower column (wrong for both short and long poems); measuring the widest line in the browser.

### D2. On the public page a collection is a native `<details>`

Each item is a row with the title link and the count, followed by a `<details>` whose `<summary>` holds only the arrow
and a screen-reader text, «Произведения сборника «<title>»». The `<summary>` is placed at the right end of the row with
CSS (the list item is the positioning box, and the row keeps room for it); the nested list is the details' content. The
browser owns the state, announces it, and gives Enter and Space. No client module, so NFR-4 of public-collections stays
as it is, and the button works before hydration (NFR-1). It is not a promise for a browser without JavaScript: the
author page is streamed, and React's own scripts reveal it. The browser's default marker is hidden. The poems stay in
the page's HTML, so search engines still see the links.

Next keeps recently left pages mounted but hidden (`cacheComponents`), so a collection a guest opened is still open when
they come back, by link or by Back. The owner wants exactly that (2027-01-01), and nothing has to be written for it.

The title link stays outside `<summary>`: a link inside a button-like element is unreliable for screen readers.

Rejected: a client component with `aria-expanded` (JavaScript on a public page for what the browser does by itself).

### D3. On the board the state is a set of open collection ids, and the button is a plain `button`

`SortableWorkBoard` holds `openCollectionIds` in `useState`, empty at first. Only the button changes the set: an id
stays in it when its collection becomes empty, so that collection is open again with its next poem (owner, 2027-01-01).
It is UI state of one component, so no store. `BoardRow` takes two optional parts after the title, each a child of the
row of its own, so CSS can put the count under the title and leave the button on the title's line (D5): the count and,
when the collection has poems, a `button` with `aria-expanded` and the same label as D2. The drag code has to know and
keep the state, which a native `<details>` would hide from it.

The public row and the board's row repeat a few classes. The two features do not import each other, and the project's
rule is to repeat a sibling's look rather than extract it. Only the plural form is shared (D5).

### D4. A closed collection is one place

The model gets one new value next to the arrangement:

```ts
/** What the board shows beyond the arrangement: which lists a held poem can enter, and how. */
interface BoardLayout {
  readonly openCollectionIds: ReadonlySet<string>;
  /** False on a collection's own page, where no free list exists. */
  readonly hasFreeList: boolean;
}
```

- `boardPlaces`: an open collection keeps its `n + 1` places, a closed or an empty one has the place with index 0, and
  the free list is left out when `hasFreeList` is false.
- `arrangeOverByPointer`: over the row of a closed collection the poem goes to index 0, over an open list's own area it
  goes last, as today.
- `BoardCollectionItem` registers its row as a droppable that answers `{ kind: "list", container }`, enabled only while
  the collection is closed and has poems, under its own droppable id: the nested list's id stays with the nested list.
  An empty collection keeps today's drop area.
- While a poem is held inside a closed collection, `BoardPoemList` renders that poem alone. The held row stays mounted,
  which `@dnd-kit` needs, and the author sees what they hold. It costs one row of height on entering and nothing when
  the drag starts, so the page does not jump under the pointer.
- The layout is part of the drag: `beginDrag` stores it in `DragState`, and the buttons ignore presses while an item is
  held. So the places cannot change under a held item, and no handler reads an outdated set.
- After a stored drop into a closed collection no handle exists. The target is decided at the drop: a collection closed
  then gives focus to its button, also when the author opened it while the move was sending (owner, 2027-01-01). If the
  handle is gone when the answer arrives, because the author closed the collection meanwhile, the button takes focus
  too. A request for focus is answered or dropped on the first pass with the handles enabled; leaving it pending would
  steal focus when the collection is opened later.
- The repair looks for the handle or the button inside its own list's root, not in the whole document: a hidden kept page
  can hold the same poem's handle. One queue, `useFocusRepair`, serves the handle, the button and the alert: each
  request is used once, and hiding the page drops it, so a kept page that comes back does not pull focus. The alert
  itself stays, as FR-6 of `work-ordering` asks. (As built in group 3, 2027-01-02.)

Rejected: opening a collection when a poem hovers over it (timers, a page that jumps, and the owner chose "stays
closed"); showing a drop area under every closed collection while a poem is held (with ten collections the page would
grow by ten rows as the drag starts).

### D5. Counts are derived, and only the plural rule is shared

`src/shared/lib/text/` gets one pure function that picks a Russian form for a number with `Intl.PluralRules("ru")`,
given the three forms. It knows nothing about poems. The forms themselves live in each feature's messages module.

- Below 640 px the count goes under the title by CSS alone; the order in the DOM stays title, count, button (owner,
  2027-01-02: beside the count a 320 px row leaves the title about 60 px and breaks words).
- The collection's own page: `CollectionContent` shows «Сборник · <count>» from the poems it already filters for the
  list, so no read is added. A move there never changes it; after a stale move the refresh brings the new number.
- Public count: `collection.poems.length`. Board count: the length of the list in the shown arrangement.
- Public total: a small server component in `poems` (`AuthorPoemsTotal`) that reads the same memoized `listAuthorPoems`
  as the sections below, so it adds no read. The author route puts it before the two sections.
- Board total: the sum over the shown arrangement. A move never changes it.

### D6. Bold titles use the text face

In the two lists the title drops `font-display` and takes `font-bold`. Noto Sans is loaded as a variable font, so no
font file is added. Prata stays everywhere else, `font-synthesis-weight: none` included.

### D7. The collection page gets its list from the route

`CollectionPage` takes `renderPoems: (target) => ReactNode`, called with the collection's id, title and its poems in the
author's order, also when there are none: after a stale move that emptied the collection the list must stay mounted, or
its alert would vanish with it (owner, 2027-01-01). The heading is rendered only with poems, in a wrapper that stays in
place, so the list keeps its state when the heading goes. With no poems and no alert the list renders no element at all,
its live region included, and the wrapper is `empty:hidden`, because an empty child of a `gap` column still takes a gap.
The wrapper is labelled by the heading only while the heading exists. The route file passes `work-ordering`'s new
`CollectionPoemsOrder`. This is the same pattern as `renderModeration`; neither feature learns about the other. The page
keeps its own reads and its failure rules, and no read is added. The heading «Произведения» stays in
`collection-management`.

`CollectionPoemsOrder` is a client component that reuses `useMoveSubmit`, `useFocusRepair`, `useBoardDrag`,
`BoardPoemList`, the alert and the live region with an arrangement of one open collection, no free poems, and
`hasFreeList: false`. The list keeps the page's present look: `BoardPoemList` gets a flat variant with the `text-lg`
titles of today's `CollectionPoemList`, no indent and no side line (owner, 2027-01-01). It renders no collection row and
no `ConnectionNotice`; `useConnection` only disables its handles. `movePoemAction` is used as is: `from` and `to` are
the same collection, which the database function already supports.

The hooks now have two users, so by `docs/architecture.md` they move first, in a step with no change in behaviour: the
`use-*` hooks, `board-dnd-config.ts` and `board-drag-ids.ts` go from `SortableWorkBoard/` to `work-ordering/hooks/`.
Each `DndContext` gets its own id.

`SortableWorkBoard` and `CollectionPoemsOrder` share the hooks, not a common "board" component: two callers with
different lists do not justify one.

Rejected: a second read inside `work-ordering` (the page would read the same poems twice); importing `work-ordering`
from `collection-management` (NFR-3).

```mermaid
sequenceDiagram
    actor A as Author
    participant P as CollectionPoemsOrder (browser)
    participant S as movePoemAction (server)
    participant D as Database
    A->>P: drops «В» above «А»
    P->>P: shows the new order at once, disables the handles
    P->>S: poem id, from and to = this collection, index 0
    S->>S: ids guard, then session
    alt no session
        S-->>P: unauthenticated
        P->>A: redirect to /login with the session-expired message
    else session
        S->>D: consume the move allowance (order_move)
        alt over 30 a minute
            S-->>P: rate-limited
            P->>A: old order, alert with focus
        else allowed
            S->>D: move_my_poem
            alt moved
                D-->>S: moved, author id
                S->>S: expire the author's public tag, refresh
                S-->>P: ok, the page with the new order
                P->>A: focus on the handle
            else stale or not-found
                D-->>S: stale
                S->>S: refresh only
                S-->>P: stale, the page with the stored list
                P->>A: alert with focus
            else blocked account, or database unreachable
                D-->>S: error
                S-->>P: restricted or failed
                P->>A: old order, alert with focus
            end
        end
    end
    Note over P,S: A call that never answers is caught in the browser and shown as failed
```

When the collection itself is gone, the refresh of the "stale or not-found" branch ends in the page's own 404, without an
alert.

A drop into a closed collection on `/account/poems` takes the same path on the server. What is new is where focus goes:

```mermaid
sequenceDiagram
    actor A as Author
    participant B as SortableWorkBoard (browser)
    participant S as movePoemAction (server)
    A->>B: drops a free poem on the closed «Осень»
    B->>B: poem first in «Осень», new counts, remembers that «Осень» was closed
    B->>S: poem id, from free, to «Осень», index 0
    opt the author opens «Осень» meanwhile
        A->>B: presses its button, the poems are shown
    end
    alt moved
        S-->>B: ok
        B->>A: focus on «Осень»'s button
    else refused, failed, or no answer
        S-->>B: the reason
        B->>A: the poem back among the free ones, old counts, alert with focus
    else stale
        S-->>B: stale, the stored lists
        B->>A: alert with focus
    end
```

### D8. The home list decides on the server whether the button exists

After the admin check, `AddToHomeControlContent` asks `listHomeEntries()` (the existing guarded
`admin_list_home_entries`) whether the entry is in its list and passes `isChosen` to the button component. Only an admin
at the second factor pays for this read. A failed read counts as "not chosen": the button shows, and the database still
answers `already-in-list`.

The button component stays mounted either way, so the message survives the refresh: with `isChosen` it renders the
message, if there is one, and no button; with neither it renders `null`, not an empty box that would take a gap.
`already-in-list` now also refreshes the page (it changed nothing, so no cache tag expires), which makes the server the
only source of `isChosen`. When an answer arrives the message takes focus, because the button that had it may be gone.
The message is cleared when the page is hidden, the way `useSaveNotice` does it, so a kept page does not come back with
an old one. An answer to a press made before the page was hidden sets no message, even if it arrives after the return
(D9), because a message does not outlive the visit (home-curation FR-8): on return the server says whether the entry is
chosen, and after a refusal the button is there to press again; the pending state is reset all the same, or the button
would stay disabled on return.

Rejected: hiding the button from the last answer in the browser (a second source of the same fact); returning `null`
from the server component when chosen (the success message would vanish with the button); reading the public
`home_featured_ids` (`admin` may not import `home`, and it leaves out entries whose author is not public).

```mermaid
sequenceDiagram
    actor A as Admin
    participant B as AddToHomeButton (browser)
    participant S as Server
    participant D as Database
    A->>S: opens a poem page
    S->>D: admin check, then admin_list_home_entries
    alt the list can't be read
        D-->>S: error
        S-->>B: isChosen = false
    else the list is read
        D-->>S: entries
        S-->>B: isChosen = is the poem in the list
    end
    A->>B: presses «Показать на главной»
    B->>S: addHomePoemAction
    S->>D: admin_add_home_poem
    alt added
        S->>S: expire the home tag, refresh
        S-->>B: added, isChosen = true
        B->>A: success message with focus, no button
    else already-in-list
        S->>S: refresh only
        S-->>B: already-in-list, isChosen = true
        B->>A: «Уже показано на главной.» with focus, no button
    else limit-reached
        S->>D: admin_list_home_entries
        S-->>B: limit-reached with the entries, or null
        B->>A: the replacement dialog, or the limit message (D9)
    else not-found, refused or failed
        S-->>B: the reason
        B->>A: message with focus, the button stays
    end
    Note over B,S: A call that never answers is caught in the browser and shown as failed, the button stays
```

### D9. A replacement is one database function behind a choice dialog

**Database.** A new migration adds `admin_replace_home_entry(kind text, id uuid, replaced_id uuid)`, guarded like its
neighbours: security definer, empty `search_path`, `assert_admin()` first, executable by `authenticated` only, the
list's advisory lock before any read, 22023 for a bad `kind` or a missing id. It answers, in this order: `not-found`
(the new poem or author does not exist or is not public), `already-in-list`, then `replaced` or `stale`. The write is
one `update` that puts the new id, and a new `created_at`, in the old entry's row, so its position stays and the list
never has 3 or 5 entries. `stale` is that update's row count of 0, not a check before it: deleting a poem or a profile
takes its entry out without the lock. The function does not ask for a full list: the admin picked an entry, and it is
still there.

**Server.** On `limit-reached` the add action calls `listHomeEntries()` and answers with the entries of the control's
kind, or with `null` when that read failed. The decision and the data arrive together, nothing was written, so nothing
is refreshed, and `AddToHomeControlContent` passes only `isChosen`. The read stands once, beside the add in
`runHomeWrite`, and the add gets a result type of its own, in which only `limit-reached` carries entries.
`replaceHomeEntryAction` takes `kind`, `id` and `replacedId` and runs through `runHomeWrite`: `replaced` expires the
home tag and refreshes, `already-in-list` and `stale` only refresh, `not-found` does nothing.

**Browser.** The press always calls the add first: the database alone knows whether the list is full. On `limit-reached`
with entries the new `ReplaceHomeEntryDialog` opens, built on the shared `Dialog` with the radio cards of
`GroundChoiceDialog`; without entries today's limit message shows. An answer of the database closes the dialog and goes
through the message and the focus of D8. Every close ends in the same `close` event, which comes later than the answer,
so the close carries its reason, as in `use-leave-prompt.ts`: only a cancel gives focus to the button, by an explicit
call, and after an answer the message keeps it. A call that failed (unreachable, session ended, right refused) shows its
text in the dialog, which stays open, and the text takes focus. While the call runs the dialog can't be closed.

Hiding the page closes the dialog and gives up the call, of an add and of a replacement alike: its answer resets the
pending state and nothing else, also when the admin is back before it arrives (owner, 2027-01-02). The page shows the
outcome anyway, because the server's refresh decides whether the button exists.

The shared `Dialog` needs one correction for this. While closing is not allowed it opens itself again after any close,
and a hidden page keeps the last value of that rule, so a page left in the middle of a call would get an invisible modal
dialog that blocks the next page. The layout effect that stores `closable` gets a cleanup that stores `true`, so a close
on a hidden page stands. The page closes the dialog in a layout effect's cleanup, through a ref to the element it
opened, because the ref of a hidden page is already empty later. Hiding is a reason of its own, not a cancel: it moves no
focus.

Offline or on a slow connection «Заменить» is disabled and the dialog shows the connection notice. The button on the
page then uses `aria-disabled` and ignores a press, as «Удалить сборник» does, so focus can return to it.

An entry with an empty label, or a poem with no author name, shows «Автор без имени» in that place; the text lives in
the dialog, and the list function stays as it is.

Rejected: remove and then add from the app (two writes: a failure between them leaves 3 entries, and the new one lands
last); replacing the last or the oldest entry without asking (the admin would lose a choice unseen); taking the dialog's
entries from the page, with a refresh on `limit-reached` (the answer is painted before the refreshed page, so the dialog
would open with the old list or not at all).

```mermaid
sequenceDiagram
    actor A as Admin
    participant B as AddToHomeButton (browser)
    participant S as Server
    participant D as Database
    A->>B: presses «Показать на главной»
    B->>S: addHomePoemAction
    S->>D: admin_add_home_poem
    D-->>S: limit-reached
    S->>D: admin_list_home_entries
    alt the list can't be read
        S-->>B: limit-reached, entries = null
        B->>A: today's limit message with focus
    else the list is read
        S-->>B: limit-reached, the 4 entries
        B->>A: the dialog
    end
    A->>B: picks an entry, presses «Заменить»
    B->>S: replaceHomeEntryAction
    S->>D: admin_replace_home_entry
    alt replaced
        S->>S: expire the home tag, refresh
        S-->>B: replaced, isChosen = true
        B->>A: dialog closes, success message with focus, no button
    else already-in-list
        S->>S: refresh only
        S-->>B: already-in-list, isChosen = true
        B->>A: dialog closes, «Уже показано на главной.» with focus, no button
    else stale
        S->>S: refresh only
        S-->>B: stale
        B->>A: dialog closes, message with focus, the button stays
    else not-found
        S-->>B: not-found
        B->>A: dialog closes, message with focus, the button stays
    else refused, or the call failed
        S-->>B: the reason
        B->>A: the dialog stays open, the reason with focus
    end
```

## Risks / Trade-offs

- A poem dropped into a closed or an empty collection disappears from view → the count changes at once, the live region
  names the collection, and focus lands on the button that opens it.
- `@dnd-kit` loses a held item whose node unmounts → the held poem is always rendered (D4); a component test drives a
  drag into a closed collection, and the browser check repeats it with mouse, touch and keyboard.
- Recorded browser scenarios and component tests that read nested poems will fail → they open the collection first;
  tests change only where the requirement changed.
- A kept page comes back with a collection open, though the request said "always closed" → the owner's decision after
  Gate 1; a full load always starts closed.
- The collection page's client bundle grows by the drag-and-drop library → only for signed-in authors, and NFR-2 checks
  that no public route and no other account route gets it (two admin pages already use the library).
- An epigraph longer than every line of the poem sets the block's width → correct by FR-1; its own limit of 28em stays.
- A full list costs the admin one request before the dialog opens → rare, and it is the only answer that is never old.
- An entry removed between the two reads of a `limit-reached` answer gives a dialog with 3 entries → harmless: a picked
  one is still replaced in its place.
- A refresh that belongs to a page the admin has left may not reach its kept copy (not provable without a browser) →
  task 7.8 leaves the page during a slow replacement. If the button is still there on return, the run stops and asks the
  owner: the requirement or the code has to change.
- The app calls a function the database does not have yet → the migration goes first (below); until then only the
  replacement fails, with «Не удалось сохранить. Попробуйте ещё раз.».

## Migration Plan

1. The owner makes a backup and pushes the migration to the hosted database before the PR into `main` is merged: a merge
   deploys the app. The old app keeps working, because nothing in it calls the new function.
2. Rollback: revert the app, then drop `admin_replace_home_entry(text, uuid, uuid)`. No data changes.
