# Spec Delta

## MODIFIED Requirements

### Requirement: Collections section on the author page (FR-2)
On `/authors/<id>` for a public author with at least one visible collection, below the profile (after the about section, or after the photo when there is no about) and the line with the author's total (collapsible-collections-and-polish FR-3), and before the «Произведения» section, the page SHALL show a section with the level-2 heading «Сборники произведений» and a list with one item per visible collection, in the author's order (drag-and-drop-ordering FR-5; a collection never ordered by its author keeps the order it was created in, newest first). Each item SHALL show, in one row, the collection's title as a link to `/authors/<id>/collections/<collectionId>`, the number of its poems with the right Russian word form («1 произведение», «3 произведения», «5 произведений»), and at the right end a button with an arrow. On a screen narrower than 640 px the count SHALL stand under the title instead of beside it, with the button still at the right end of the title's first line. Every collection SHALL be closed on each full load of the page: its poems SHALL NOT be visible. Pressing the button SHALL show, under the row, a nested list of the collection's poems in the author's order (drag-and-drop-ordering FR-2, FR-3), each only its title as a link to `/authors/<id>/poems/<poemId>`, and turn the arrow from down to up; pressing it again SHALL hide the list and turn the arrow back. Each collection SHALL open and close on its own. Returning within the site, by link or by Back or Forward, to a page the app still keeps SHALL show each collection as the visitor left it (owner, 2027-01-01); a page no longer kept opens with every collection closed. Where another requirement says that a collection on this page lists a poem, or that a poem is under it, it means the collection's list as shown while the collection is open. A thin line SHALL stand above the first collection and below each one, its open list included, and no line between poems (collapsible-collections-and-polish FR-5). No description and no date SHALL be shown in the section. With no visible collection, the section SHALL NOT be rendered. The section SHALL keep the look of the author's own board on `/account/poems` (the same list, spacing, link style, count, and button), without drag handles.

#### Scenario: Collections with their poems
- **GIVEN** a public author whose collections are ordered «Весна» then «Осенний цикл», «Весна» holding «Первый снег», and «Осенний цикл» holding «Осенний сад» then «Ночной вокзал» in the author's order
- **WHEN** a guest opens `/authors/<id>`
- **THEN** a level-2 heading «Сборники произведений» is followed by «Весна» with «1 произведение», then «Осенний цикл» with «2 произведения», and no poem of either is visible
- **AND** after the guest opens both, «Первый снег» is under «Весна», and «Осенний сад», «Ночной вокзал» are under «Осенний цикл», in that order
- **AND** «Весна» links to `/authors/<id>/collections/<its id>`, and «Ночной вокзал» links to `/authors/<id>/poems/<its id>`

#### Scenario: No visible collection
- **GIVEN** a public author with free poems and only empty collections
- **WHEN** a guest opens `/authors/<id>`
- **THEN** no «Сборники произведений» heading or list exists, and the «Произведения» section lists the free poems

#### Scenario: Following a collection title
- **GIVEN** a guest on `/authors/<id>` with a visible collection
- **WHEN** they activate the collection's title
- **THEN** the collection's public page opens

#### Scenario: Open and close
- **GIVEN** a guest on `/authors/<id>` with the closed collections «Весна» and «Осенний цикл»
- **WHEN** they press «Весна»'s button
- **THEN** «Весна»'s poems are shown, its arrow points up, and «Осенний цикл» stays closed
- **AND** pressing the button again hides the poems and turns the arrow down

#### Scenario: Word forms
- **GIVEN** visible collections of 1, 3, 5, 11, and 21 poems
- **WHEN** a guest opens `/authors/<id>`
- **THEN** their counts read «1 произведение», «3 произведения», «5 произведений», «11 произведений», and «21 произведение»

#### Scenario: Narrow screen
- **GIVEN** the visible collection «Зимние тетради» of 5 poems
- **WHEN** a guest opens `/authors/<id>` at 320 px
- **THEN** «5 произведений» stands under «Зимние тетради», no word of the title is broken, and the page does not scroll sideways

#### Scenario: Back from a poem
- **GIVEN** a guest who opened «Весна» and followed a poem under it
- **WHEN** they go back
- **THEN** «Весна» is still open and the other collections are closed
- **AND** after a reload every collection is closed

#### Scenario: The author's order beats the creation date
- **GIVEN** a public author who dragged the older collection «Осенний цикл» above the newer «Весна»
- **WHEN** a guest opens `/authors/<id>`
- **THEN** «Осенний цикл» is listed before «Весна»

### Requirement: Accessible public collections (NFR-6)
The section and the page SHALL keep a correct heading order (the author's or the collection's level-1 heading, then level-2 headings), the nested poem list SHALL be a list inside its collection's list item, every link's accessible name SHALL be its visible title, each collection's button SHALL have the accessible name «Произведения сборника «<title>»», SHALL work with Enter and Space, and SHALL tell a screen reader whether the list is open, the poem and collection text SHALL be marked as Russian, and every link and button SHALL show a visible focus outline. The turn of the arrow SHALL NOT be animated under reduced motion.

#### Scenario: Keyboard and screen reader
- **GIVEN** a guest using only the keyboard on `/authors/<id>` with a visible collection
- **WHEN** they tab through the collections section
- **THEN** focus reaches each collection's title, then its button, then, only when the collection is open, each of its poem titles in reading order, each with a visible outline
- **AND** a screen reader announces the button as closed or open, and an open poem list as nested in the collection's item

### Requirement: Russian UI copy verbatim (NFR-8)
Every user-facing text SHALL match the proposal's UI copy table exactly: «Сборники произведений», «Сборники сейчас недоступны.», «Произведения», and, from collapsible-collections-and-polish, «<n> произведение», «<n> произведения», «<n> произведений», «Произведения сборника «<title>»».

#### Scenario: Copy check
- **GIVEN** the change is complete
- **WHEN** the feature's copy constants are compared with the proposal's UI copy table
- **THEN** every text matches character for character
