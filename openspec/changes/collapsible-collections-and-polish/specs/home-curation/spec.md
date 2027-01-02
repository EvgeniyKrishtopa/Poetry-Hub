# Spec Delta

## ADDED Requirements

### Requirement: Replace a chosen entry from the page (collapsible-collections-and-polish FR-8)
When an admin presses «Показать на главной» and the list of that kind already holds 4 entries, a dialog SHALL list those entries in their order: a poem with its author's name, an author by name, an author who has no name with a text saying so, and an entry the home page does not show with a mark saying so. No entry SHALL be selected at first, and the replacement SHALL NOT be possible until one is. Confirming SHALL put the new poem or author exactly in the place of the selected entry, in one step: the selected entry leaves the list and the others keep their places. The dialog SHALL then close, and the success message and the button SHALL behave as after an add. Closing the dialog without confirming SHALL write nothing and return focus to the button, also while the button is disabled because the connection is lost or slow. When the selected entry has been removed meanwhile, or the new one chosen or made not public meanwhile, confirming SHALL change nothing; the dialog SHALL close, and a message that says what happened SHALL take focus. When the call fails, the dialog SHALL stay open with the same selection, and the reason SHALL be shown in it and take focus. While the call runs the dialog SHALL NOT close. Returning within the site to a page the app still keeps SHALL show no open dialog, and an answer to a call sent before the admin left SHALL show no message and open no dialog, whenever it arrives. Poems SHALL replace only poems and authors only authors.

#### Scenario: Replace a poem in its place
- **GIVEN** an admin and the chosen poems A, B, C, D
- **WHEN** the admin presses «Показать на главной» on the page of E, selects B and confirms
- **THEN** the next request for `/` lists A, E, C, D, «Показано на главной.» is shown and has focus, and the button is gone

#### Scenario: Replace an author
- **GIVEN** an admin, 4 chosen authors and 4 chosen poems
- **WHEN** the admin replaces the third author from the page of a fifth one
- **THEN** the fifth author is the third chosen author, and the chosen poems are unchanged

#### Scenario: A free place left
- **GIVEN** an admin and 3 chosen poems
- **WHEN** the admin presses the control on a fourth poem
- **THEN** the poem is added at the end and no dialog opens

#### Scenario: Cancelled
- **GIVEN** the open dialog with an entry selected
- **WHEN** the admin cancels, presses Escape, or presses outside the dialog
- **THEN** nothing is written, the dialog closes, and focus is on «Показать на главной»

#### Scenario: The selected entry is gone
- **GIVEN** the open dialog and an entry removed meanwhile in another tab
- **WHEN** the admin selects that entry and confirms
- **THEN** nothing is written, the dialog closes, a message that the list changed has focus, and the button stays

#### Scenario: The new one was chosen meanwhile
- **GIVEN** the open dialog on a poem that was chosen meanwhile in another tab
- **WHEN** the admin confirms
- **THEN** nothing is written, «Уже показано на главной.» is shown and has focus, and the button is gone

#### Scenario: The new one is no longer public
- **GIVEN** the open dialog on a poem that was deleted meanwhile, or whose author is no longer public
- **WHEN** the admin confirms
- **THEN** nothing is written, the dialog closes, and a message that the poem can't be found has focus

#### Scenario: The server can't be reached
- **GIVEN** the open dialog with an entry selected
- **WHEN** the admin confirms and the call fails
- **THEN** the dialog stays open with the same entry selected, and a message that saving failed has focus

#### Scenario: Cancelled while offline
- **GIVEN** the open dialog and a connection lost meanwhile
- **WHEN** the admin cancels
- **THEN** focus is on «Показать на главной», and pressing it does nothing until the connection is back

#### Scenario: An entry that is not shown
- **GIVEN** a full list with a poem whose author is no longer public
- **WHEN** the dialog opens
- **THEN** that poem is listed with the mark «не показывается на главной» and can be replaced

#### Scenario: An author without a name
- **GIVEN** a full list with an author who has erased both names
- **WHEN** the dialog opens
- **THEN** that author is listed as «Автор без имени» with the mark «не показывается на главной»

#### Scenario: Left and returned
- **GIVEN** the open dialog
- **WHEN** the admin goes Back and returns to the page within the site
- **THEN** no dialog is open and nothing was written

#### Scenario: The answer comes after the return
- **GIVEN** a replacement still being sent when the admin left the page
- **WHEN** the admin is back on the page and the answer arrives
- **THEN** no message and no dialog is shown, and the button is there only if the poem isn't chosen

## MODIFIED Requirements

### Requirement: Choose from the page (FR-8)
A signed-in admin whose session is `aal2` SHALL see a «Показать на главной» control on every public poem page and every public author page whose poem or author is not in its home list yet, including the admin's own poem and own author page (the moderation controls stay hidden there; this control checks only that the reader is an admin with the second factor). On the page of a poem or an author that is already in its home list the control SHALL NOT be rendered (collapsible-collections-and-polish FR-7). When the home list can't be read, the control SHALL be rendered. Pressing it SHALL add that poem or author at the end of its list; the button SHALL then go away, and the success message SHALL stay and take focus. A message SHALL NOT outlive the visit: returning within the site to a page the app still keeps SHALL show no earlier message and SHALL NOT move focus. A guest, a non-admin or an admin below `aal2` SHALL NOT see the control and the page SHALL NOT make an admin check for them beyond the existing one-per-request answer. At most 4 poems and at most 4 authors can be chosen: pressing it when the list is full SHALL write nothing and offer to replace a chosen entry (collapsible-collections-and-polish FR-8), or, when the home list can't be read, show a message that the limit is reached; pressing it for an entry chosen meanwhile (another tab, another admin) SHALL change nothing, say it is already shown, and the button SHALL go away with focus on the message.

#### Scenario: Admin adds a poem
- **GIVEN** an admin and 3 chosen poems
- **WHEN** the admin presses «Показать на главной» on a public poem page
- **THEN** the poem becomes the fourth chosen poem, «Показано на главной.» is shown and has focus, and the button is gone
- **AND** the next request for `/` lists it as the fourth card

#### Scenario: Limit reached
- **GIVEN** an admin and 4 chosen poems
- **WHEN** the admin presses the control on a fifth poem
- **THEN** nothing is written and the replacement dialog lists the 4 chosen poems

#### Scenario: Limit reached and the home list can't be read
- **GIVEN** an admin, 4 chosen poems and a read of the home list that fails
- **WHEN** the admin presses the control on a fifth poem
- **THEN** nothing is written, no dialog opens, and a message says the limit of 4 is reached

#### Scenario: Already chosen
- **GIVEN** a poem and an author that are already chosen
- **WHEN** an admin opens the poem's page and the author's page
- **THEN** neither page renders «Показать на главной»

#### Scenario: Chosen meanwhile in another tab
- **GIVEN** a poem page opened while the poem was not chosen, and the poem chosen since in another tab
- **WHEN** the admin presses the control
- **THEN** nothing is written, «Уже показано на главной.» is shown and has focus, and the button is gone

#### Scenario: Removed from the home page
- **GIVEN** a poem an admin has just added from its page and then removed on `/admin/home`
- **WHEN** they return to the poem's page by link
- **THEN** «Показать на главной» is shown, and no «Показано на главной.» is

#### Scenario: The home list can't be read
- **GIVEN** an admin and a read of the home list that fails
- **WHEN** they open a public poem page
- **THEN** «Показать на главной» is shown, and the rest of the page renders

#### Scenario: Admin's own poem
- **GIVEN** an admin who has a public author profile and a poem of their own that is not chosen
- **WHEN** they open that poem's page
- **THEN** «Показать на главной» is shown and works
- **AND** the delete and add-to-review-list controls are not shown

#### Scenario: Author page
- **GIVEN** an admin and 2 chosen authors
- **WHEN** the admin presses the control on a public author page
- **THEN** the author becomes the third chosen author

#### Scenario: Guest sees no control
- **GIVEN** a signed-out visitor
- **WHEN** they open a poem page
- **THEN** no «Показать на главной» control is rendered

#### Scenario: Admin without the second factor
- **GIVEN** an admin with an `aal1` session
- **WHEN** they open a public poem page
- **THEN** no «Показать на главной» control is rendered

### Requirement: Admin-only guarded writes (FR-10)
Adding, replacing, moving and removing entries SHALL be possible only through guarded database functions that check the caller is an admin before anything else, and the tables SHALL accept no direct insert, update or delete from the client roles. The limit of 4 per list and the uniqueness of an entry SHALL be enforced in the database, not only in the UI. Reading the list for the public home page SHALL return only entries whose poem or author is public.

#### Scenario: Non-admin cannot write
- **GIVEN** a signed-in non-admin
- **WHEN** the browser calls an add, replace, move or remove function
- **THEN** the call is refused and no row changes

#### Scenario: Direct table write refused
- **GIVEN** a signed-in admin
- **WHEN** the browser inserts into either table directly
- **THEN** the insert is refused

#### Scenario: Limit holds under two simultaneous adds
- **GIVEN** 3 chosen poems
- **WHEN** two admins add different poems at the same moment
- **THEN** exactly one succeeds and the list has 4 entries

#### Scenario: Two admins replace the same entry
- **GIVEN** the chosen poems A, B, C, D
- **WHEN** two admins replace B at the same moment, one with E and the other with F
- **THEN** exactly one succeeds, the other is told that the list changed, and the list has 4 entries

### Requirement: A chosen item that goes away leaves (FR-11)
A chosen poem or author SHALL NOT appear on the home page once the poem or the author's profile is deleted, or the author is no longer public (a public author is one with a first and last name set). An entry whose poem or profile is deleted SHALL be removed from the list with it, the remaining entries keep their order, and the freed slot can be filled. An entry whose author is no longer public but still exists SHALL stay on `/admin/home`, marked as not shown, until an admin removes or replaces it, so no slot is held invisibly.

#### Scenario: Author deletes a chosen poem
- **GIVEN** a chosen poem
- **WHEN** its author deletes it
- **THEN** `/` and `/admin/home` no longer show it and the list has one free slot

#### Scenario: Admin deletes a chosen poem
- **GIVEN** a chosen poem
- **WHEN** an admin deletes it as moderation
- **THEN** `/` and `/admin/home` no longer show it

#### Scenario: Author's profile is deleted
- **GIVEN** a chosen author with a chosen poem
- **WHEN** the author's profile is deleted
- **THEN** neither the author card nor the poem card is shown, and both entries are gone from `/admin/home`

#### Scenario: Author stops being public
- **GIVEN** a chosen author who is no longer public
- **WHEN** a visitor opens `/` and an admin opens `/admin/home`
- **THEN** the home page shows no card for them and the admin's list shows the entry marked as not shown, with a remove button

### Requirement: Admin change shows on the next request (FR-13)
After an admin's add, replacement, move or remove succeeds, the next request for `/` SHALL show the new list. A write that fails SHALL NOT expire the home page.

#### Scenario: Fresh after add
- **GIVEN** the home page is cached without poem P
- **WHEN** an admin adds P and then a visitor opens `/`
- **THEN** the page shows P

#### Scenario: Failed write keeps the cache
- **GIVEN** an add that the database refuses
- **WHEN** the action ends
- **THEN** the home page's cache is not expired

#### Scenario: Fresh after a replacement
- **GIVEN** the home page is cached with poem B
- **WHEN** an admin replaces B with E and then a visitor opens `/`
- **THEN** the page shows E in B's place and does not show B
