# Spec Delta

## MODIFIED Requirements

### Requirement: Collection page (FR-6)
`/account/poems/collections/<collectionId>` SHALL show the collection's title as the level-1 heading, its description split into paragraphs on blank lines when it has one, a single line break inside a paragraph shown as a line break (spec-clarify, 2026-11-04); then, when the collection holds poems, the level-2 heading «Произведения» and a list of the collection's poems, in the author's order (drag-and-drop-ordering FR-9), each item a drag handle and the title as a link to `/account/poems/<poemId>` (add-poems-to-collections FR-2), where the author can change the order (collapsible-collections-and-polish FR-6); and below them, in one row, the link styled as a button «Редактировать сборник» (to `/account/poems/collections/<collectionId>/edit`), the button «Произведения сборника» (add-poems-to-collections FR-2, FR-3), and the danger button «Удалить сборник», in that order. «Произведения сборника» SHALL be shown exactly when the collection holds at least one poem or the author has at least one free poem (user decision, 2026-11-07); otherwise it SHALL not be rendered. With no poems in the collection, neither the «Произведения» heading nor the list SHALL be rendered. An id that isn't one of the signed-in author's collections — unknown, malformed, or another author's — or any collection while the own profile isn't public SHALL render the 404 page. A failed read of the collection or of its poems SHALL show the generic error screen. While loading, the page SHALL show a skeleton.

#### Scenario: Own collection
- **GIVEN** a signed-in author with the collection «Осенний цикл», description «Стихи октября», holding no poems, and no free poems
- **WHEN** they open its page
- **THEN** the heading «Осенний цикл», the paragraph «Стихи октября», «Редактировать сборник», and «Удалить сборник» are shown
- **AND** no «Произведения» heading and no «Произведения сборника» button exist

#### Scenario: Collection with poems
- **GIVEN** the collection «Осенний цикл» holds «Ночной вокзал» (created 2026-10-02) and «Осенний сад» (created 2026-10-01)
- **WHEN** its author opens its page
- **THEN** the heading «Произведения» and the links «Ночной вокзал», «Осенний сад», in the author's order for that collection, each to `/account/poems/<its id>` and each after its handle «Переместить произведение «<title>»», are shown between the description and the button row
- **AND** the button row reads «Редактировать сборник», «Произведения сборника», «Удалить сборник»

#### Scenario: Empty collection, free poems exist
- **GIVEN** an empty collection and an author with one free poem
- **WHEN** they open the collection's page
- **THEN** «Произведения сборника» is shown and no «Произведения» heading exists

#### Scenario: Every poem in another collection
- **GIVEN** an empty collection «Весна» and an author whose every poem is in «Осенний цикл»
- **WHEN** they open «Весна»'s page
- **THEN** «Произведения сборника» is not rendered
- **AND** on «Осенний цикл»'s page it is shown

#### Scenario: Line breaks in the description
- **GIVEN** a description «Стихи октября\nи ноября\n\nБез посвящений»
- **WHEN** its author opens the collection page
- **THEN** two paragraphs are shown, the first on two lines «Стихи октября» / «и ноября», the second «Без посвящений»

#### Scenario: No description
- **GIVEN** a collection stored without a description, no poems in it, and no free poems
- **WHEN** its author opens its page
- **THEN** only the heading and the two buttons are shown, with no empty paragraph

#### Scenario: Another author's collection
- **GIVEN** a signed-in author and a collection id of another author
- **WHEN** they open `/account/poems/collections/<that id>`
- **THEN** the 404 page renders

#### Scenario: Read fails
- **GIVEN** the database can't be reached
- **WHEN** the author opens one of their collection pages
- **THEN** the generic error screen is shown

### Requirement: Offline or slow connection on collection pages (FR-14)
While the browser reports no connection, or its own estimate reports a slow one, the create form, the edit form, the collection page, the open delete dialog, and the collection poems page SHALL show the existing offline or slow notice (the add form's texts) — above the form, above the button row, above the dialog's buttons, or above the checkbox list — and «Создать сборник», «Сохранить изменения», «Удалить сборник», «Произведения сборника», the dialog's «Удалить», every checkbox and «Сохранить выбранное» on the collection poems page, and the leave dialog's «Сохранить изменения» there SHALL be disabled; they SHALL be enabled again when the connection is back (add-poems-to-collections FR-9: on the collection poems page every action is frozen, user request 2026-11-07). On the collection page the handles of the poem list SHALL be disabled too, and the one notice above the button row SHALL serve both (collapsible-collections-and-polish FR-6). «Удалить сборник» and «Произведения сборника» SHALL be disabled with `aria-disabled="true"` (announced as disabled, presses ignored, still focusable), so focus can stay on or return to them; the others use the native `disabled` attribute (spec-clarify, 2026-11-04). Fields on the forms, links, «Отменить изменения», «Отмена», and the leave dialog's «Уйти без сохранения» and «Остаться» SHALL stay enabled. A request that fails because the connection dropped SHALL keep every value — the selection included — and show the offline notice, not a failure alert.

#### Scenario: Offline on the edit form
- **GIVEN** a changed edit form
- **WHEN** the browser goes offline
- **THEN** «Нет подключения к интернету. Сохранение станет доступно, когда связь восстановится.» is shown above the form, «Сохранить изменения» is disabled, and the fields stay editable
- **AND** when the browser is online again, the notice goes and «Сохранить изменения» is enabled

#### Scenario: Offline on the collection page
- **GIVEN** a collection page showing «Произведения сборника»
- **WHEN** the browser goes offline
- **THEN** the offline notice is shown once, above the buttons, every drag handle is disabled, «Удалить сборник» and «Произведения сборника» are disabled, and «Редактировать сборник» stays a working link

#### Scenario: Offline while the delete dialog is open
- **GIVEN** the delete dialog is open
- **WHEN** the browser goes offline
- **THEN** the offline notice is shown inside the dialog above its buttons and the dialog's «Удалить» is disabled, while «Отмена» stays enabled

#### Scenario: Offline on the collection poems page
- **GIVEN** the collection poems page with one box checked and not saved
- **WHEN** the browser goes offline
- **THEN** the offline notice is shown above the list, every checkbox and «Сохранить выбранное» are disabled, and the checked box stays checked
- **AND** when the browser is online again, the notice goes and the boxes and the button are enabled

#### Scenario: Slow connection on the collection poems page
- **GIVEN** the collection poems page
- **WHEN** the browser's estimate reports a slow connection
- **THEN** the slow notice is shown above the list and every checkbox and «Сохранить выбранное» are disabled

#### Scenario: Connection drops during a save
- **GIVEN** a changed selection on the collection poems page
- **WHEN** the author presses «Сохранить выбранное» and the request fails because the connection dropped
- **THEN** the offline notice is shown, no failure alert is shown, and the selection is kept
