# collection-management Specification

## Purpose
TBD - created by archiving change add-poem-collections. Update Purpose after archive.
## Requirements
### Requirement: Create page and form (FR-3)
`/account/poems/collections/new` SHALL show the level-1 heading «Создание сборника» and a form with a text input «Название сборника», a multi-line text area «Описание (необязательно)», and the submit button «Создать сборник». Both values SHALL be trimmed before they are checked and stored. The title SHALL be required and at most 60 characters (code points) after trimming; the description SHALL be at most 1000 characters after trimming, and a blank description SHALL be stored as no description. The browser SHALL check the fields before sending and show each field's error under it («Обязательное поле.», «Не более 60 символов.», «Не более 1000 символов.»), with focus on the first invalid field; the server SHALL apply the same rules again. While the request is sending, the button SHALL read «Создание…», the whole form SHALL be disabled and dimmed, and a second press SHALL send nothing. A signed-in reader whose own profile is missing or not public SHALL see «Чтобы создавать сборники, укажите имя и фамилию в профиле автора.» and the link «Перейти к профилю автора» (`/account/author`) instead of the form. While loading, the page SHALL show the heading and a form skeleton.

#### Scenario: Empty title
- **GIVEN** a signed-in author with a public profile on the create page
- **WHEN** they leave «Название сборника» blank (or only spaces) and press «Создать сборник»
- **THEN** no request is sent, «Обязательное поле.» shows under the title, and focus is on the title input

#### Scenario: Over-long fields
- **GIVEN** the create page
- **WHEN** the author enters a 61-character title and a 1001-character description and presses «Создать сборник»
- **THEN** no request is sent, «Не более 60 символов.» and «Не более 1000 символов.» show under their fields, and focus is on the title input

#### Scenario: Server repeats the checks
- **GIVEN** a request to the create action that bypasses the browser check with a blank title
- **WHEN** the server receives it
- **THEN** nothing is stored and the answer is `invalid` with the title's error

#### Scenario: Sending
- **GIVEN** a valid form
- **WHEN** the author double-clicks «Создать сборник»
- **THEN** the button reads «Создание…», the form is disabled, and exactly one collection is created

#### Scenario: Profile not public
- **GIVEN** a signed-in reader whose profile has no last name
- **WHEN** they open `/account/poems/collections/new`
- **THEN** the not-public text and «Перейти к профилю автора» are shown and no form is shown

### Requirement: Creating a collection (FR-4)
The browser SHALL send only the title and the description; the server SHALL take the author from the session and store the collection for the caller's own public profile. On success the author SHALL be taken to `/account/poems`, replacing the create page in the history, where «Сборник «<title>» создан.» SHALL be shown once (a reload or a later visit shows nothing) and the new collection SHALL be listed in «Сборники произведений». A failure SHALL show its message in a `role="alert"` element above the submit button, keep both values, and move focus to the alert: «Чтобы создавать сборники, укажите имя и фамилию в профиле автора.» when the profile stopped being public, «Сохранение сейчас недоступно. Попробуйте позже.» when the service is unavailable, «Что-то пошло не так. Попробуйте ещё раз.» otherwise. When the session can't be refreshed, nothing SHALL be stored and the author SHALL be taken to `/login`, which shows «Сессия истекла. Войдите снова.» once.

#### Scenario: Created
- **GIVEN** a signed-in author with a public profile and no collections
- **WHEN** they create «Осенний цикл» with the description «Стихи октября»
- **THEN** they are on `/account/poems`, «Сборник «Осенний цикл» создан.» is shown, and the section «Сборники произведений» lists «Осенний цикл»
- **AND** pressing the browser's Back button does not return to the filled create form

#### Scenario: Notice shows once
- **GIVEN** the author just saw «Сборник «Осенний цикл» создан.»
- **WHEN** they reload `/account/poems`
- **THEN** the notice is not shown and the collection is still listed

#### Scenario: Service unavailable
- **GIVEN** the database can't be reached
- **WHEN** the author submits a valid form
- **THEN** «Сохранение сейчас недоступно. Попробуйте позже.» is shown above the button, focus is on it, and both fields keep their values

#### Scenario: Session expired
- **GIVEN** an author whose session can't be refreshed
- **WHEN** they submit a valid form
- **THEN** nothing is stored, they land on `/login`, and «Сессия истекла. Войдите снова.» is shown once

### Requirement: Collection create limit (FR-5)
An author SHALL be able to create at most 50 collections in any 30 days, counted over creations — a deleted collection still counts until it is 30 days old. The database function that inserts SHALL enforce the limit, so a direct API call can't skip it. Over the limit, nothing SHALL be stored and the form SHALL show «Слишком много новых сборников. Попробуйте позже.» in its alert, values kept.

#### Scenario: Fifty-first collection
- **GIVEN** an author who created 50 collections in the last 30 days and deleted 10 of them
- **WHEN** they submit the create form
- **THEN** nothing is stored and «Слишком много новых сборников. Попробуйте позже.» is shown

### Requirement: Collection page (FR-6)
`/account/poems/collections/<collectionId>` SHALL show the collection's title as the level-1 heading, its description split into paragraphs on blank lines when it has one, a single line break inside a paragraph shown as a line break (spec-clarify, 2026-11-04); then, when the collection holds poems, the level-2 heading «Произведения» and a list of the collection's poems, in the author's order (drag-and-drop-ordering FR-9), each item only the title as a link to `/account/poems/<poemId>` (add-poems-to-collections FR-2); and below them, in one row, the link styled as a button «Редактировать сборник» (to `/account/poems/collections/<collectionId>/edit`), the button «Произведения сборника» (add-poems-to-collections FR-2, FR-3), and the danger button «Удалить сборник», in that order. «Произведения сборника» SHALL be shown exactly when the collection holds at least one poem or the author has at least one free poem (user decision, 2026-11-07); otherwise it SHALL not be rendered. With no poems in the collection, neither the «Произведения» heading nor the list SHALL be rendered. An id that isn't one of the signed-in author's collections — unknown, malformed, or another author's — or any collection while the own profile isn't public SHALL render the 404 page. A failed read of the collection or of its poems SHALL show the generic error screen. While loading, the page SHALL show a skeleton.

#### Scenario: Own collection
- **GIVEN** a signed-in author with the collection «Осенний цикл», description «Стихи октября», holding no poems, and no free poems
- **WHEN** they open its page
- **THEN** the heading «Осенний цикл», the paragraph «Стихи октября», «Редактировать сборник», and «Удалить сборник» are shown
- **AND** no «Произведения» heading and no «Произведения сборника» button exist

#### Scenario: Collection with poems
- **GIVEN** the collection «Осенний цикл» holds «Ночной вокзал» (created 2026-10-02) and «Осенний сад» (created 2026-10-01)
- **WHEN** its author opens its page
- **THEN** the heading «Произведения» and the links «Ночной вокзал», «Осенний сад», in the author's order for that collection, each to `/account/poems/<its id>`, are shown between the description and the button row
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

### Requirement: Collection edit page (FR-7)
`/account/poems/collections/<collectionId>/edit` SHALL show the level-1 heading «Редактирование сборника» and the create form's fields, rules, and messages, filled with the stored title and description (an empty text area when there is none). The 404, error, and loading rules SHALL be the collection page's.

#### Scenario: Filled form
- **GIVEN** the collection «Осенний цикл» with the description «Стихи октября»
- **WHEN** its author opens its edit page
- **THEN** «Редактирование сборника» is shown, the title input holds «Осенний цикл», and the text area holds «Стихи октября»

#### Scenario: Another author's collection
- **GIVEN** a collection id of another author
- **WHEN** a signed-in author opens its edit page
- **THEN** the 404 page renders

### Requirement: Collection change detection (FR-8)
The edit form SHALL count as changed exactly when saving would store something different: the trimmed title or the trimmed description (blank read as none) differs from the stored one. While unchanged, it SHALL show the link «Вернуться к сборнику» to the collection page and no save or discard button; while changed, «Сохранить изменения» and «Отменить изменения» and not that link. «Отменить изменения» SHALL put both fields back to the values the page opened with, clear field errors and the failure alert, send nothing, ask no confirmation, and move focus to «Вернуться к сборнику». While a save is sending, «Отменить изменения» SHALL be disabled.

#### Scenario: Only spaces added
- **GIVEN** the edit page of «Осенний цикл»
- **WHEN** the author adds a space at the end of the title
- **THEN** «Вернуться к сборнику» is still shown and no «Сохранить изменения» exists

#### Scenario: Real change, then discard
- **GIVEN** the author changed the description
- **WHEN** they press «Отменить изменения»
- **THEN** both fields hold the stored values, «Вернуться к сборнику» is shown and focused, and no request was sent

### Requirement: Saving a collection edit (FR-9)
The browser SHALL send the collection id and both fields; the server SHALL take the author from the session, and the database SHALL change only the title and the description, and only of a collection belonging to the caller's own public profile. While sending, the button SHALL read «Сохранение…», the form SHALL be disabled and dimmed, and a double click SHALL save once. On success the author SHALL be taken to the collection page (a history push), which SHALL show «Изменения сохранены.» once and the new values.

#### Scenario: Saved
- **GIVEN** the edit page of «Осенний цикл»
- **WHEN** the author changes the title to «Осенний цикл 2026» and presses «Сохранить изменения»
- **THEN** they are on the collection page, «Изменения сохранены.» is shown, and the heading reads «Осенний цикл 2026»

#### Scenario: Back after a save
- **GIVEN** the author just saved and is on the collection page
- **WHEN** they press the browser's Back button
- **THEN** the edit page shows the saved values and the link «Вернуться к сборнику»

### Requirement: Collection edit limit (FR-10)
An author SHALL be able to make at most 10 save attempts per minute on collection edits, counted per signed-in account after the session check and before the update. Over the limit, nothing SHALL be changed and the alert SHALL read «Слишком много сохранений. Попробуйте через минуту.», values kept.

#### Scenario: Eleventh save in a minute
- **GIVEN** an author who made 10 collection save attempts in the last minute
- **WHEN** they press «Сохранить изменения»
- **THEN** nothing is changed and «Слишком много сохранений. Попробуйте через минуту.» is shown above the form

### Requirement: Collection edit failures (FR-11)
A failure that keeps the author on the edit page SHALL show its message in a `role="alert"` element above the form, keep every value, move focus to the alert, and leave «Сохранить изменения» enabled; nothing SHALL retry on its own. The messages SHALL be the poem edit form's: «Сохранение сейчас недоступно. Попробуйте позже.», «Что-то пошло не так. Попробуйте ещё раз.», and «Чтобы сохранять изменения, укажите имя и фамилию в профиле автора.» when the own profile stopped being public. When the session can't be refreshed, nothing SHALL be saved and the author SHALL be taken to `/login` with «Сессия истекла. Войдите снова.» once. When the collection no longer exists (deleted in another tab), nothing SHALL be saved and the author SHALL be taken to `/account/poems`, which shows «Сборник уже удалён.» once.

#### Scenario: Service unavailable
- **GIVEN** a changed edit form and an unreachable database
- **WHEN** the author presses «Сохранить изменения»
- **THEN** «Сохранение сейчас недоступно. Попробуйте позже.» is shown above the form, focused, and the changed values stay

#### Scenario: Deleted in another tab
- **GIVEN** a changed edit form whose collection was deleted in another tab
- **WHEN** the author presses «Сохранить изменения»
- **THEN** they are on `/account/poems` and «Сборник уже удалён.» is shown once

#### Scenario: Profile no longer public
- **GIVEN** a changed edit form and the author cleared their last name in another tab
- **WHEN** they press «Сохранить изменения»
- **THEN** nothing is saved, the alert reads «Чтобы сохранять изменения, укажите имя и фамилию в профиле автора.», and the values stay

#### Scenario: Session expired
- **GIVEN** a changed edit form and a session that can't be refreshed
- **WHEN** the author presses «Сохранить изменения»
- **THEN** nothing is saved and they land on `/login` with «Сессия истекла. Войдите снова.»

### Requirement: Leaving the collection edit page with unsaved changes (FR-12)
While the edit form is changed, and while a save is sending, a click on any link to a page other than this collection's page or its edit page SHALL NOT navigate; the dialog «Есть несохранённые изменения» SHALL say «Сначала сохраните изменения.» with «Продолжить редактирование». Closing the tab, reloading, or typing an address SHALL show the browser's own leave confirmation. «Выйти» SHALL ask first, as on the poem edit page (auth). Back/Forward SHALL NOT be blocked; going to the collection page and back (by link or Back/Forward) SHALL show the unsaved values while Next keeps the hidden page, unless the collection was deleted meanwhile: then returning to the edit page SHALL show the 404 page and the unsaved values are dropped (spec-clarify, 2026-11-04).

#### Scenario: Header link blocked
- **GIVEN** a changed edit form
- **WHEN** the author clicks «Наши авторы» in the header
- **THEN** the page stays, and the dialog «Есть несохранённые изменения» with «Сначала сохраните изменения.» opens

#### Scenario: The collection page is allowed
- **GIVEN** a changed edit form
- **WHEN** the author follows a link to this collection's page and then returns with Back
- **THEN** the collection page opened, and the edit form shows the unsaved values again

#### Scenario: Deleted while the draft was hidden
- **GIVEN** a changed edit form, and the author followed the link to this collection's page and deleted the collection there
- **WHEN** they return to the edit page with the browser's Back button
- **THEN** the 404 page renders and no unsaved values are shown

#### Scenario: Unchanged form
- **GIVEN** an unchanged edit form
- **WHEN** the author clicks any header link
- **THEN** the page navigates with no dialog

### Requirement: Deleting a collection (FR-13)
«Удалить сборник» SHALL open a dialog titled «Удалить сборник?» with «Сборник «<title>» будет удалён без возможности восстановления.», «Отмена» (focused on open) and the danger button «Удалить». Closing the dialog in any way SHALL delete nothing and return focus to «Удалить сборник». The browser SHALL send only the collection id; the server SHALL take the author from the session, and the database SHALL delete only a collection belonging to the caller's own profile. While deleting, «Удалить» SHALL read «Удаление…», both buttons SHALL be disabled, the dialog SHALL not close, and a double click SHALL delete once. On success the author SHALL be taken to `/account/poems` (replacing the collection page in the history), which SHALL show «Сборник «<title>» удалён.» once, list the remaining collections, and list the deleted collection's poems, now free, in the plain poem list below the section (show-only-free-poems FR-3, user decision 2026-11-10); with none left, the section «Сборники произведений» SHALL not be rendered. When the collection no longer exists, the author SHALL be taken to `/account/poems` with «Сборник уже удалён.» once. A failure SHALL show «Не удалось удалить сборник. Попробуйте позже.» in a `role="alert"` element in the open dialog and change nothing. When the session can't be refreshed, nothing SHALL be deleted and the author SHALL be taken to `/login` with «Сессия истекла. Войдите снова.» once.

#### Scenario: Cancel
- **GIVEN** the dialog is open
- **WHEN** the author presses «Отмена», ×, or Escape
- **THEN** the dialog closes, the collection still exists, and focus is on «Удалить сборник»

#### Scenario: Deleted, others remain
- **GIVEN** an author with the collections «Осенний цикл» and «Весна»
- **WHEN** they delete «Осенний цикл»
- **THEN** they are on `/account/poems`, «Сборник «Осенний цикл» удалён.» is shown, and the section lists only «Весна»

#### Scenario: Last one deleted
- **GIVEN** an author with only «Осенний цикл»
- **WHEN** they delete it
- **THEN** they are on `/account/poems`, the deleted notice is shown, and no «Сборники произведений» heading or list exists

#### Scenario: Deleted collection's poems move into the plain list
- **GIVEN** an author whose collection «Осенний цикл» holds «Ночной вокзал» (created 2026-10-02), whose collection «Весна» holds «Осенний сад», and who has the free poem «Первый снег» (created 2026-10-03)
- **WHEN** they delete «Осенний цикл»
- **THEN** they are on `/account/poems`, the section lists only «Весна» with «Осенний сад» under it, and the plain poem list is «Первый снег», «Ночной вокзал», in that order
- **AND** «Осенний сад» is not in the plain poem list

#### Scenario: Already deleted
- **GIVEN** the collection was deleted in another tab
- **WHEN** the author confirms the delete
- **THEN** they are on `/account/poems` and «Сборник уже удалён.» is shown once

#### Scenario: Failure
- **GIVEN** an unreachable database
- **WHEN** the author confirms the delete
- **THEN** «Не удалось удалить сборник. Попробуйте позже.» is shown in the open dialog and the collection still exists

### Requirement: Offline or slow connection on collection pages (FR-14)
While the browser reports no connection, or its own estimate reports a slow one, the create form, the edit form, the collection page, the open delete dialog, and the collection poems page SHALL show the existing offline or slow notice (the add form's texts) — above the form, above the button row, above the dialog's buttons, or above the checkbox list — and «Создать сборник», «Сохранить изменения», «Удалить сборник», «Произведения сборника», the dialog's «Удалить», every checkbox and «Сохранить выбранное» on the collection poems page, and the leave dialog's «Сохранить изменения» there SHALL be disabled; they SHALL be enabled again when the connection is back (add-poems-to-collections FR-9: on the collection poems page every action is frozen, user request 2026-11-07). «Удалить сборник» and «Произведения сборника» SHALL be disabled with `aria-disabled="true"` (announced as disabled, presses ignored, still focusable), so focus can stay on or return to them; the others use the native `disabled` attribute (spec-clarify, 2026-11-04). Fields on the forms, links, «Отменить изменения», «Отмена», and the leave dialog's «Уйти без сохранения» and «Остаться» SHALL stay enabled. A request that fails because the connection dropped SHALL keep every value — the selection included — and show the offline notice, not a failure alert.

#### Scenario: Offline on the edit form
- **GIVEN** a changed edit form
- **WHEN** the browser goes offline
- **THEN** «Нет подключения к интернету. Сохранение станет доступно, когда связь восстановится.» is shown above the form, «Сохранить изменения» is disabled, and the fields stay editable
- **AND** when the browser is online again, the notice goes and «Сохранить изменения» is enabled

#### Scenario: Offline on the collection page
- **GIVEN** a collection page showing «Произведения сборника»
- **WHEN** the browser goes offline
- **THEN** the offline notice is shown above the buttons, «Удалить сборник» and «Произведения сборника» are disabled, and «Редактировать сборник» stays a working link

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

### Requirement: Collections fresh after every write (FR-15)
After a create, a save, or a delete, the author's next screen and every page they reach afterwards in that tab, by link or by Back/Forward, SHALL show the current collections: the list on `/account/poems`, whether its section is shown, each collection's title and description, and, after a delete, the deleted collection's poems in the plain poem list on `/account/poems` (show-only-free-poems FR-3). After an edit, a delete, and a collection poems save that stored a change, the next request for the author's public page and for any of their public collection pages SHALL show the result, with no wait for a cache lifetime (public-collections FR-7).

#### Scenario: Back after a delete
- **GIVEN** an author who opened «Осенний цикл», holding «Ночной вокзал», from `/account/poems` and deleted it, so the delete replaced the collection page in the history with `/account/poems`
- **WHEN** they press Back, then Forward
- **THEN** every page reached is `/account/poems` or an earlier page, none of them lists «Осенний цикл», and the collection page is never reached through history
- **AND** every `/account/poems` reached lists «Ночной вокзал» in the plain poem list
- **AND** opening the collection's old address directly shows the 404 page

#### Scenario: Public page after a delete
- **GIVEN** a cached public author page listing «Осенний цикл» with «Ночной вокзал» under it
- **WHEN** the author deletes «Осенний цикл» and a guest then opens `/authors/<id>` and the collection's public address
- **THEN** «Осенний цикл» is not listed, «Ночной вокзал» is in the «Произведения» list, and the collection's public address renders the 404 page

#### Scenario: Public page after an edit
- **GIVEN** a cached public collection page of «Осенний цикл»
- **WHEN** the author renames it «Осень» and a guest then opens that page
- **THEN** the heading reads «Осень»

### Requirement: Guests can't reach collection pages (FR-16)
A signed-out page request for `/account/poems/collections/new`, `/account/poems/collections/<id>`, `/account/poems/collections/<id>/edit`, or `/account/poems/collections/<id>/poems` (add-poems-to-collections FR-13) SHALL be redirected to `/login` before the page renders, and each page SHALL also check the session itself.

#### Scenario: Guest
- **GIVEN** a signed-out visitor
- **WHEN** they request any of the four paths
- **THEN** the response is a redirect to `/login`, and no collection content is rendered

### Requirement: Collection database integrity (NFR-1)
A collection of a public author that holds at least one poem SHALL be readable by everyone, `anon` included, in its id, author, title, description, and creation time (public-collections NFR-1). Any other collection — empty, or of a profile that isn't public — SHALL be readable only by its author. No client role SHALL insert, update, or delete a row directly; the only writes SHALL be the three `security definer` functions, each resolving the owner from the session and taking no author argument. Updates SHALL change only the title and the description; create and update SHALL require a public own profile; delete SHALL not. The table's checks SHALL reject a blank or over-long title, an over-long description, and an empty-string description.

#### Scenario: Direct calls
- **GIVEN** pgTAP tests as `anon`, as another author, and as the owner
- **WHEN** they select, insert, update, and delete collections directly and call the three functions
- **THEN** `anon` and another author see only the owner's non-empty collections while the owner's profile is public, and the owner also sees their empty ones; direct writes fail for every role; another author gets `not-found` from update and delete; and only the owner's function calls change the owner's rows

#### Scenario: Hidden collections
- **GIVEN** an owner with the empty collection «Весна», the collection «Осенний цикл» whose only poem was then deleted, and, as a second case, the same owner with a non-public profile and a non-empty collection
- **WHEN** `anon` and another author select collections directly
- **THEN** none of these collections is returned, and the owner still reads each of them

### Requirement: Server-rendered collection pages (NFR-2)
The four collection pages and the section on `/account/poems` SHALL be Server Components; the only client modules in `collection-management` SHALL be the create form, the edit form (with their shared fields and form hook), the leave guard both the edit form and the collection poems form use, the edit form's leave dialog, the collection page's connection-aware button row, the delete button with its dialog, the «Произведения сборника» button, the collection poems form with its leave dialog, the one-time list notice, and the saved notice. No collection or poem data SHALL be kept in a client cache or store, except that the list notice's store SHALL hold the outcome and one title until the notice shows, the saved notice's store only the id of the collection just saved, and the collection poems form its own selection as component state for as long as the page is open (add-poems-to-collections NFR-2).

#### Scenario: Static check
- **GIVEN** the change is complete
- **WHEN** `src/features/collection-management/` and `src/app/(authorized)/account/poems/collections/` are searched for `"use client"`
- **THEN** the only matches are the modules listed above

### Requirement: Collection module boundaries (NFR-3)
Collections SHALL live in their own feature, imported only through its public API by `breadcrumbs` and the route files; `poem-management` and `collection-management` SHALL NOT import each other, and `/account/poems`'s route file SHALL compose them through slot props and one read function: the feature's per-request read of which own poems are in a collection, which the route passes to the poem list so it can leave those poems out (show-only-free-poems NFR-1). The section and the poem list SHALL use that one read, memoized per request, so they always agree (show-only-free-poems NFR-2). The feature SHALL import `auth` and `authors` only through their public APIs and nothing from `poems`, `poem-management`, or the public `collections` feature (public-collections NFR-3); the one cache tag of an author's public works SHALL come from `shared/config`. It SHALL repeat the poem flows' logic in its own files — its form hook, leave guard, leave dialog, write-log helpers, the tag expiry, and the owner's poem page path — and SHALL reuse from `shared/` only domain-free code that is already there (the connection status and its notice, the leave-block store and its answers, the one-time notice hook, the session-expired store, the Supabase clients and error classifier, the UI primitives) plus the `TextAreaField` primitive (user decision, 2026-11-04) and the per-author cache tag (public-collections NFR-3). Its leave guard SHALL exist once, in the feature's `hooks/`, used by both the edit form and the collection poems form (add-poems-to-collections NFR-3).

#### Scenario: Static check
- **GIVEN** the change is complete
- **WHEN** `src/features/collection-management/` is searched for `@/features/poems`, `@/features/poem-management`, `@/features/collections`, and `navigator.onLine`, and `src/features/poem-management/` for `@/features/collection-management`
- **THEN** there are no matches
- **AND** `beforeunload` appears in `collection-management` only in `hooks/use-leave-guard.ts`

#### Scenario: One membership read per request
- **GIVEN** a signed-in author with collections and poems
- **WHEN** they open `/account/poems`
- **THEN** `my_collected_poems` is called once for the request, and the section and the poem list are built from that one result

### Requirement: Accessible collection flows (NFR-4)
Every field SHALL have a visible label tied to it, its error announced through `aria-describedby` and `aria-invalid`; failure alerts SHALL use `role="alert"`, the one-time notices and the connection notice `role="status"`; the section SHALL be a `<section>` labelled by its level-2 heading; the dialog SHALL be the shared `Dialog` with its title as its accessible name; every action SHALL be reachable and usable by keyboard alone.

#### Scenario: Keyboard only
- **GIVEN** a keyboard-only author
- **WHEN** they create, open, edit, and delete a collection
- **THEN** every step works with Tab, Enter, Space, and Escape, and focus lands where the requirements above say

### Requirement: No collection content in logs (NFR-5)
Server log lines from collection writes and reads SHALL carry the operation and the failure kind only — never a title, a description, a collection id, or an author id.

#### Scenario: Failed save logged
- **GIVEN** an update that fails in the database
- **WHEN** the log line is written
- **THEN** it reads `[collection-management] <operation> failed: <error class or code>` and holds none of the values

### Requirement: Design tokens for collections (NFR-6)
The new components SHALL style with the project's design tokens and shared primitives only — no color literals or arbitrary values — and the delete buttons SHALL use the danger tone.

#### Scenario: Static check
- **GIVEN** the change is complete
- **WHEN** `src/features/collection-management/` and the new `shared/ui` component are searched for hex, `rgb(`, and `hsl(` literals
- **THEN** there are no matches

### Requirement: Russian UI copy for collections (NFR-7)
Every user-facing string SHALL match the proposal's UI copy table verbatim and live in the feature's messages module (or the shared component that owns it).

#### Scenario: Copy check
- **GIVEN** the change is complete
- **WHEN** the messages module is compared with the proposal's table
- **THEN** every entry matches character for character

### Requirement: Rendering modes of collection routes (NFR-8)
The four collection routes SHALL build as partially prerendered routes: the static shell (heading where static, skeleton) prerendered, the session and data reads inside a Suspense boundary at request time, with no route segment config (add-poems-to-collections NFR-8).

#### Scenario: Build output
- **GIVEN** `npm run build`
- **WHEN** the route list is printed
- **THEN** the four collection routes, `/account/poems/collections/[collectionId]/poems` included, are marked partially prerendered, like `/account/poems/[poemId]/edit`

### Requirement: One collection per poem (add-poems-to-collections FR-1)
A poem SHALL belong to at most one collection, and only to a collection of its own author. A poem in no collection is *free*. A newly created poem SHALL be free, and every poem stored before this change SHALL start free. Deleting a collection SHALL make its poems free, and deleting a poem SHALL take it out of its collection; neither SHALL change any other poem or collection. Which collection a poem belongs to SHALL be public for a public author, shown on the public author page and the public collection page (public-collections FR-1, user decision 2026-11-10); only its author SHALL change it, on the account pages.

#### Scenario: Deleting a collection frees its poems
- **GIVEN** the collection «Осенний цикл» holds «Ночной вокзал»
- **WHEN** its author deletes «Осенний цикл»
- **THEN** «Ночной вокзал» still exists and is listed unchecked on the collection poems page of any other collection of that author

#### Scenario: Deleting a poem
- **GIVEN** «Осенний цикл» holds «Ночной вокзал» and «Осенний сад»
- **WHEN** the author deletes «Ночной вокзал»
- **THEN** «Осенний цикл»'s page lists only «Осенний сад»

#### Scenario: New poem is free
- **GIVEN** an author with one collection
- **WHEN** they create the poem «Первый снег»
- **THEN** that collection's poems page lists «Первый снег» unchecked

#### Scenario: Public pages show membership
- **GIVEN** «Ночной вокзал» of a public author is in the collection «Осенний цикл»
- **WHEN** a guest opens the author's public page
- **THEN** «Ночной вокзал» is listed under «Осенний цикл» in the «Сборники произведений» section and not in the «Произведения» list

#### Scenario: Public pages unchanged
- **GIVEN** «Ночной вокзал» is in a collection
- **WHEN** a guest opens the poem's public page
- **THEN** it shows what it showed before the poem joined the collection, with nothing about collections (user decision, 2026-11-10)

### Requirement: Opening the collection poems page (add-poems-to-collections FR-3)
Pressing «Произведения сборника» SHALL first ask the server whether the collection still exists and still has something to manage (at least one of its own poems or one free poem of the author). While the check is sending, the button SHALL be disabled and a second press SHALL send nothing. When there is something to manage, the author SHALL be taken to `/account/poems/collections/<collectionId>/poems` (a history push). Otherwise the author SHALL stay on the collection page, and a `role="alert"` element directly under the button row SHALL show «Сборник уже удалён.» when the collection no longer exists (deleted in another tab) or the own profile is no longer public (the collection pages then answer 404, Gate 2), «Нет свободных произведений для добавления в сборник.» when nothing is left to manage, or «Не удалось открыть произведения сборника. Попробуйте позже.» when the check fails; focus SHALL stay on the button, and the alert SHALL go on the next press. When the session can't be refreshed, the author SHALL be taken to `/login` with «Сессия истекла. Войдите снова.» once.

#### Scenario: Opens the page
- **GIVEN** a collection page showing «Произведения сборника» and the author has a free poem
- **WHEN** they press «Произведения сборника»
- **THEN** they are on `/account/poems/collections/<its id>/poems`
- **AND** the browser's Back button returns them to the collection page

#### Scenario: Collection deleted in another tab
- **GIVEN** a collection page opened before the collection was deleted in another tab
- **WHEN** the author presses «Произведения сборника»
- **THEN** they stay on the page and «Сборник уже удалён.» is shown under the button row in a `role="alert"` element

#### Scenario: Nothing left to manage
- **GIVEN** a collection page of an empty collection showing «Произведения сборника», and in another tab the author's last free poem was added to another collection
- **WHEN** the author presses «Произведения сборника»
- **THEN** they stay on the page and «Нет свободных произведений для добавления в сборник.» is shown under the button row

#### Scenario: Check fails
- **GIVEN** the database can't be reached
- **WHEN** the author presses «Произведения сборника»
- **THEN** «Не удалось открыть произведения сборника. Попробуйте позже.» is shown under the button row and they stay on the page

#### Scenario: Session expired
- **GIVEN** a session that can't be refreshed
- **WHEN** the author presses «Произведения сборника»
- **THEN** they land on `/login` with «Сессия истекла. Войдите снова.»

### Requirement: Collection poems page (add-poems-to-collections FR-4)
`/account/poems/collections/<collectionId>/poems` SHALL show the level-1 heading «Произведения сборника», then the hint «Отметьте произведения сборника «<title>». Произведение может входить только в один сборник.», then a group of checkboxes named «Произведения»: one checkbox per poem that is in this collection (checked) or free (unchecked), all in one list, newest first by the poem's creation time, each labelled by the poem's title. Poems in other collections SHALL NOT be listed. When the list would be empty, the page SHALL show «Нет свободных произведений для добавления в сборник.» and the link «Вернуться к сборнику» (to the collection page) instead of the group. An id that isn't one of the signed-in author's collections — unknown, malformed, or another author's — or any collection while the own profile isn't public SHALL render the 404 page. A failed read SHALL show the generic error screen. While loading, the page SHALL show the heading and a skeleton of the list.

The server SHALL place the poems of a save by position as well (drag-and-drop-ordering FR-10): the poems newly checked SHALL become the first poems of this collection, in the order of the checklist (newest created first, then id), and the poems newly unchecked SHALL become the first of the author's free poems, in the order they had in the collection; no other poem SHALL change its position. The checklist itself SHALL stay newest first by the poem's creation time, whatever the author's order (user decision, 2026-11-11: no dragging on this page).

#### Scenario: Collection and free poems
- **GIVEN** «Осенний цикл» holds «Ночной вокзал» (created 2026-10-02); the author's «Осенний сад» (2026-10-03) is free and «Весенний дождь» (2026-10-04) is in «Весна»
- **WHEN** they open «Осенний цикл»'s poems page
- **THEN** the heading «Произведения сборника», the hint naming «Осенний цикл», and two checkboxes in order «Осенний сад» (unchecked), «Ночной вокзал» (checked) are shown
- **AND** «Весенний дождь» is not listed, and no «Сохранить выбранное» button exists

#### Scenario: Nothing to manage
- **GIVEN** an empty collection and no free poems
- **WHEN** the author opens its poems page by address
- **THEN** «Нет свободных произведений для добавления в сборник.» and «Вернуться к сборнику» are shown, and no checkbox exists

#### Scenario: Another author's collection
- **GIVEN** a collection id of another author
- **WHEN** a signed-in author opens `/account/poems/collections/<that id>/poems`
- **THEN** the 404 page renders

#### Scenario: Read fails
- **GIVEN** the database can't be reached
- **WHEN** the author opens a collection poems page
- **THEN** the generic error screen is shown

#### Scenario: A poem added to a collection goes first
- **GIVEN** the collection «Осенний цикл» with «Осенний сад» then «Ночной вокзал», and the free poem «Первый снег»
- **WHEN** the author checks «Первый снег» and saves
- **THEN** the collection lists «Первый снег», «Осенний сад», «Ночной вокзал» on the collection page and on `/authors/<id>/collections/<its id>`

#### Scenario: A poem taken out goes first among the free poems
- **GIVEN** the collection «Осенний цикл» holding «Осенний сад», and the free poems «Первый снег» then «Ночные огни»
- **WHEN** the author unchecks «Осенний сад» and saves
- **THEN** the free poems are «Осенний сад», «Первый снег», «Ночные огни»

### Requirement: Selection and change detection (add-poems-to-collections FR-5)
The page SHALL count as changed exactly when the set of checked poems differs from the stored set of the collection's poems. While changed, the button «Сохранить выбранное» SHALL be shown and enabled. While unchanged and no save has succeeded since the page opened, neither «Сохранить выбранное» nor «Вернуться к сборнику» SHALL be shown. Checking a box and unchecking it again SHALL count as no change. "Since the page opened" counts from the last full load: returning by Back/Forward to a page Next still keeps restores it as it was left — the saved notice, the disabled button, and the link included — while a reload or a new visit by link opens it fresh (spec-clarify, 2026-11-07).

#### Scenario: One poem added
- **GIVEN** a poems page with the free poem «Осенний сад» unchecked
- **WHEN** the author checks «Осенний сад»
- **THEN** «Сохранить выбранное» is shown and enabled

#### Scenario: One poem removed
- **GIVEN** a poems page with the collection's poem «Ночной вокзал» checked
- **WHEN** the author unchecks it
- **THEN** «Сохранить выбранное» is shown

#### Scenario: Back to the stored selection
- **GIVEN** the author checked «Осенний сад»
- **WHEN** they uncheck it again
- **THEN** no «Сохранить выбранное» button exists

### Requirement: Saving the collection's poems (add-poems-to-collections FR-6)
The browser SHALL send the collection id, the poems newly checked, and the poems newly unchecked; the server SHALL take the author from the session, and the database SHALL store the whole change at once or nothing. While sending, the button SHALL read «Сохранение…», every checkbox and the button SHALL be disabled, and a double click SHALL save once. On success the author SHALL stay on the page: the list SHALL show the stored selection; «Сохранить выбранное» SHALL stay visible and be disabled; «Произведения сборника сохранены.» SHALL be shown in a `role="status"` element above the list, and the link «Вернуться к сборнику» (to the collection page) SHALL be shown below the button. The next checkbox change SHALL hide the notice and the link and enable the button; if the selection returns to the stored one, the disabled button and the link SHALL show again, without the notice.

#### Scenario: Saved
- **GIVEN** «Осенний цикл» holds «Ночной вокзал», and «Осенний сад» is free
- **WHEN** the author checks «Осенний сад», unchecks «Ночной вокзал», and presses «Сохранить выбранное»
- **THEN** they stay on the page, «Произведения сборника сохранены.» and «Вернуться к сборнику» are shown, «Сохранить выбранное» is disabled, «Осенний сад» is checked and «Ночной вокзал» unchecked
- **AND** «Осенний цикл»'s page lists only «Осенний сад»

#### Scenario: Sending
- **GIVEN** a changed selection
- **WHEN** the author double-clicks «Сохранить выбранное»
- **THEN** the button reads «Сохранение…», every checkbox is disabled, and exactly one save is stored

#### Scenario: Change after a save
- **GIVEN** the author just saved
- **WHEN** they check another box
- **THEN** the notice and «Вернуться к сборнику» are gone and «Сохранить выбранное» is enabled

### Requirement: Collection poems save limit (add-poems-to-collections FR-7)
An author SHALL be able to make at most 10 save attempts per minute on collection poems pages, counted per signed-in account after the session check and before the save. Over the limit, nothing SHALL be changed and the alert SHALL read «Слишком много сохранений. Попробуйте через минуту.», the selection kept.

#### Scenario: Eleventh save in a minute
- **GIVEN** an author who made 10 collection poems save attempts in the last minute
- **WHEN** they press «Сохранить выбранное»
- **THEN** nothing is changed and «Слишком много сохранений. Попробуйте через минуту.» is shown above the list

### Requirement: Collection poems save failures (add-poems-to-collections FR-8)
A failure that keeps the author on the page SHALL show its message in a `role="alert"` element above the list, keep the selection, move focus to the alert, and leave «Сохранить выбранное» enabled; nothing SHALL retry on its own. The messages SHALL be «Сохранение сейчас недоступно. Попробуйте позже.», «Что-то пошло не так. Попробуйте ещё раз.», and «Чтобы сохранять изменения, укажите имя и фамилию в профиле автора.» when the own profile stopped being public. When a newly checked poem is no longer free, or a newly unchecked poem is no longer in this collection (changed in another tab), or either no longer exists, nothing SHALL be saved, the list SHALL reload with the stored poems and the stored selection, and the alert SHALL read «Часть произведений уже недоступна: список обновлён. Отметьте произведения заново.»; when the reloaded list is empty, the alert SHALL stay above «Нет свободных произведений для добавления в сборник.» and «Вернуться к сборнику» (spec-clarify, 2026-11-07). When the collection no longer exists, nothing SHALL be saved and the author SHALL be taken to `/account/poems`, which shows «Сборник уже удалён.» once. When the session can't be refreshed, nothing SHALL be saved and the author SHALL be taken to `/login` with «Сессия истекла. Войдите снова.» once.

#### Scenario: Service unavailable
- **GIVEN** a changed selection and an unreachable database
- **WHEN** the author presses «Сохранить выбранное»
- **THEN** «Сохранение сейчас недоступно. Попробуйте позже.» is shown above the list, focused, and the selection stays

#### Scenario: Poem taken by another collection meanwhile
- **GIVEN** the author checked the free poem «Осенний сад», and in another tab added «Осенний сад» to «Весна»
- **WHEN** they press «Сохранить выбранное»
- **THEN** nothing is saved, «Часть произведений уже недоступна: список обновлён. Отметьте произведения заново.» is shown, and the list no longer holds «Осенний сад» and shows the stored selection
- **AND** no other checked poem was added

#### Scenario: Stale save leaves nothing to manage
- **GIVEN** an empty collection, the author checked its only free poem, and in another tab added that poem to another collection
- **WHEN** they press «Сохранить выбранное»
- **THEN** «Часть произведений уже недоступна: список обновлён. Отметьте произведения заново.» is shown above «Нет свободных произведений для добавления в сборник.» and «Вернуться к сборнику», and no checkbox exists

#### Scenario: Collection deleted meanwhile
- **GIVEN** a changed selection whose collection was deleted in another tab
- **WHEN** the author presses «Сохранить выбранное»
- **THEN** they are on `/account/poems` and «Сборник уже удалён.» is shown once

#### Scenario: Profile no longer public
- **GIVEN** a changed selection and the author cleared their last name in another tab
- **WHEN** they press «Сохранить выбранное»
- **THEN** nothing is saved, the alert reads «Чтобы сохранять изменения, укажите имя и фамилию в профиле автора.», and the selection stays

#### Scenario: Session expired
- **GIVEN** a changed selection and a session that can't be refreshed
- **WHEN** the author presses «Сохранить выбранное»
- **THEN** nothing is saved and they land on `/login` with «Сессия истекла. Войдите снова.»

### Requirement: Leaving the collection poems page with unsaved changes (add-poems-to-collections FR-10)
While the selection is changed, and while a save is sending, a click on any link to a page other than this one SHALL NOT navigate; it SHALL open the dialog «Есть несохранённые изменения» with the text «Сохранить выбранные произведения перед уходом?» and the buttons «Сохранить изменения» (focused on open), «Уйти без сохранения», and «Остаться», plus the dialog's close button (user decision, 2026-11-07). «Сохранить изменения» SHALL save as «Сохранить выбранное» does, reading «Сохранение…» with the dialog's buttons disabled while sending; on `saved` the author SHALL be taken to the clicked link's page; on any other outcome the dialog SHALL close and the outcome SHALL be handled as on the page (add-poems-to-collections FR-8). «Уйти без сохранения» SHALL follow the link and drop the selection. «Остаться», the close button, and Escape SHALL close the dialog with nothing sent, focus back on the clicked link. When the dialog opens while a save is already sending, it SHALL wait for that save instead of offering a choice: «Сохранить изменения» reads «Сохранение…», all its buttons and its close button are disabled, and Escape does nothing; on `saved` the author SHALL be taken to the clicked link's page (or, in the sign-out form, signed out), and on any other outcome the dialog SHALL close and the outcome SHALL be handled as on the page. No second save SHALL be sent (spec-clarify, 2026-11-07). While the connection is offline or slow, «Сохранить изменения» SHALL be disabled and focus SHALL open on «Остаться»; when the connection drops while the dialog is open and focus is on «Сохранить изменения» or has left the dialog, focus SHALL move to «Остаться» (Gate 3, 2026-11-10). Pressing «Выйти» SHALL open the same dialog in its sign-out form (text «Сохранить выбранные произведения перед выходом?», «Выйти без сохранения» in place of «Уйти без сохранения»): saving successfully then signs out; «Выйти без сохранения» signs out; «Остаться» does neither. Closing the tab, reloading, or typing an address SHALL show the browser's own leave confirmation. Back/Forward SHALL NOT be blocked; going back to this page while Next keeps the hidden page SHALL show the unsaved selection, unless the collection was deleted meanwhile, which SHALL show the 404 page.

#### Scenario: Save, then leave
- **GIVEN** a changed selection
- **WHEN** the author clicks «Наши авторы» in the header and presses «Сохранить изменения» in the dialog
- **THEN** the selection is stored and they are on the «Наши авторы» page

#### Scenario: Leave without saving
- **GIVEN** a changed selection
- **WHEN** the author clicks the breadcrumb «Управление произведениями» and presses «Уйти без сохранения»
- **THEN** they are on `/account/poems` and nothing was stored

#### Scenario: Stay
- **GIVEN** a changed selection
- **WHEN** the author clicks a header link and presses «Остаться»
- **THEN** the dialog closes, the page stays, the selection is kept, and focus is on the clicked link

#### Scenario: Save from the dialog fails
- **GIVEN** a changed selection and an unreachable database
- **WHEN** the author clicks a header link and presses «Сохранить изменения»
- **THEN** the dialog closes, the page stays, «Сохранение сейчас недоступно. Попробуйте позже.» is shown above the list, and the selection is kept

#### Scenario: Link clicked while a save is sending
- **GIVEN** the author pressed «Сохранить выбранное» and the save is still sending
- **WHEN** they click a header link
- **THEN** the dialog opens with «Сохранение…» and every button disabled, exactly one save is stored, and once it succeeds they are on the link's page

#### Scenario: Offline dialog
- **GIVEN** a changed selection while the browser is offline
- **WHEN** the author clicks a header link
- **THEN** the dialog opens with «Сохранить изменения» disabled and focus on «Остаться»

#### Scenario: Connection drops with the dialog open
- **GIVEN** the dialog is open online, with focus on «Сохранить изменения»
- **WHEN** the browser goes offline
- **THEN** «Сохранить изменения» is disabled and focus is on «Остаться»

#### Scenario: Unchanged selection
- **GIVEN** an unchanged selection, before or after a save
- **WHEN** the author clicks any header link
- **THEN** the page navigates with no dialog

### Requirement: Collection poems fresh after a save (add-poems-to-collections FR-12)
After a save, the author's next screen and every page they reach afterwards in that tab, by link or by Back/Forward, SHALL show the stored poems: the collection's list and whether «Произведения сборника» shows on the collection page, the poem lists in the section on `/account/poems` and its plain list of free poems — a poem taken out of the collection listed there, a poem added to it no longer listed (show-only-free-poems FR-4) — and the list of checkboxes on the collection poems pages of this and every other collection. A collection poems page still holding an unsaved selection (add-poems-to-collections FR-10) SHALL show the fresh list with that selection kept on top of it: boxes the author changed keep their state, and a poem that is no longer free or in this collection has no checkbox (spec-clarify, 2026-11-07).

#### Scenario: Back after a save
- **GIVEN** an author who opened «Осенний цикл»'s page, pressed «Произведения сборника», added «Осенний сад», and saved
- **WHEN** they press Back
- **THEN** the collection page lists «Осенний сад»
- **AND** «Весна»'s poems page, opened next, does not list «Осенний сад»

#### Scenario: Plain list on `/account/poems` after a save
- **GIVEN** an author whose collection «Осенний цикл» holds «Ночной вокзал» and who has the free poem «Осенний сад», with `/account/poems` loaded earlier in the tab
- **WHEN** on «Осенний цикл»'s poems page they check «Осенний сад», uncheck «Ночной вокзал», save, and then open `/account/poems` by link and again by Back
- **THEN** each time the plain poem list lists «Ночной вокзал» and not «Осенний сад», and the section lists «Осенний сад» under «Осенний цикл»

#### Scenario: Unsaved selection kept over a fresh list
- **GIVEN** on «Весна»'s poems page the author checked the free poems «Осенний сад» and «Первый снег» without saving, went Back, and then added «Осенний сад» to «Осенний цикл» and saved
- **WHEN** they go Forward to «Весна»'s poems page while Next still keeps it
- **THEN** «Первый снег» is still checked, «Осенний сад» is not listed, and «Сохранить выбранное» is shown

### Requirement: Collection membership integrity (add-poems-to-collections NFR-1)
Which collection a poem belongs to SHALL be readable from the poems table by every role that can read the poem (public-collections NFR-1); no client role SHALL change it there. The author SHALL change it only through the database's own save operation, which takes the owner from the session and no author argument. The save SHALL require a public own profile and a collection of the caller's own; SHALL add only the caller's own free poems and remove only poems in that collection; SHALL apply the whole change or, when any poem fails those rules, nothing; and SHALL change no other column of any poem. Two concurrent saves SHALL NOT put one poem in two collections. The database's own membership read operations for the author SHALL keep returning only the caller's own poems.

#### Scenario: Direct calls
- **GIVEN** pgTAP tests as `anon`, as another author, and as the owner
- **WHEN** they select `collection_id` from the poems table, update it directly, and call the read and save operations with own and others' collection and poem ids
- **THEN** every role reads `collection_id` of a public author's poems; every direct update fails; `anon` can call no read or save operation; another author's ids answer `not-found` or `stale` and change nothing; and a save with one invalid poem among valid ones changes nothing

#### Scenario: Malformed save input (added by defect fix)
- **GIVEN** a signed-in author calling the save operation directly
- **WHEN** either list is missing, holds an empty element, a duplicate, or a nested list, both are empty, one poem is in both, or a list has more than 1000 poems
- **THEN** the call is rejected as invalid input (22023), the same way for every one of these, and nothing changes

### Requirement: Accessible collection poems flow (add-poems-to-collections NFR-4)
The checkboxes SHALL be a `<fieldset>` whose `<legend>` «Произведения» names the group (it may be visually hidden), each checkbox with a visible label tied to it; the failure and manage-error alerts SHALL use `role="alert"`, the saved notice and the connection notice `role="status"`; the leave dialog SHALL be the shared `Dialog` with its title as its accessible name; every action SHALL be reachable and usable by keyboard alone.

#### Scenario: Keyboard only
- **GIVEN** a keyboard-only author
- **WHEN** they open the collection poems page from the collection page, toggle boxes with Space, save, and leave through the dialog
- **THEN** every step works with Tab, Enter, Space, and Escape, and focus lands where the requirements above say

### Requirement: No collection poems content in logs (add-poems-to-collections NFR-5)
Server log lines from the new reads, the check, and the save SHALL carry the operation and the failure kind only — never a title, a collection id, a poem id, or an author id.

#### Scenario: Failed save logged
- **GIVEN** a save that fails in the database
- **WHEN** the log line is written
- **THEN** it reads `[collection-management] <operation> failed: <error class or code>` and holds none of the values

### Requirement: Design tokens for collection poems (add-poems-to-collections NFR-6)
The new and changed components SHALL style with the project's design tokens and shared primitives only — no color literals or arbitrary values.

#### Scenario: Static check
- **GIVEN** the change is complete
- **WHEN** `src/features/collection-management/` is searched for hex, `rgb(`, and `hsl(` literals
- **THEN** there are no matches

### Requirement: Russian UI copy for collection poems (add-poems-to-collections NFR-7)
Every new user-facing string SHALL match the proposal's UI copy table verbatim and live in the feature's messages module (or the shared component that owns it).

#### Scenario: Copy check
- **GIVEN** the change is complete
- **WHEN** the messages module is compared with the proposal's table
- **THEN** every entry matches character for character

### Requirement: Restricted account on collection writes (admin-moderation FR-15)
When a collection write (create, edit, delete, poems save) fails because the caller's account is blocked or banned (SQLSTATE `AM001`, message `account restricted`), the Server Action SHALL return a failure of its own kind `restricted`, not the generic failure and not the session-expired kind. The page SHALL show one message that says the account is blocked and writes are off, keep the user's input on screen, and not retry. The collection and its poems SHALL NOT be changed.

#### Scenario: Blocked user creates a collection
- **GIVEN** the create function fails with `account restricted`
- **WHEN** a blocked user submits the new-collection form
- **THEN** the form shows the restricted message, keeps its fields, and no collection is stored

#### Scenario: Blocked user saves collection poems
- **GIVEN** the save function fails with `account restricted`
- **WHEN** the user saves their selection
- **THEN** the page shows the restricted message and the membership is unchanged

#### Scenario: Not confused with an expired session
- **GIVEN** the failure is `account restricted`
- **WHEN** the action classifies it
- **THEN** the result kind is `restricted`, not `session-expired`

### Requirement: Collection title counter (long-title-overflow FR-3)
The create and edit collection forms SHALL show under the title field the counter «<length> / 60», measured as the limit is (trimmed, in code
points), in the error colour above 60. A field error stands in the counter's row, error left, counter right. The field SHALL NOT cap typing or truncate pastes.

#### Scenario: Counting
- **GIVEN** the form with a title of 45 characters between two spaces
- **WHEN** it renders
- **THEN** the counter reads «45 / 60»

#### Scenario: Error and counter together
- **GIVEN** a title of 70 characters
- **WHEN** the form is submitted
- **THEN** «Не более 60 символов.» and «70 / 60» stand in one row, the error left and the counter right

#### Scenario: Over the limit
- **GIVEN** the form
- **WHEN** the author pastes 70 characters
- **THEN** all 70 stay in the field and the counter reads «70 / 60» in the error colour

### Requirement: Stored collection titles fit 60 characters (long-title-overflow FR-2)
The database SHALL refuse a collection title over 60 code points, including direct calls. The update that brings the
limit SHALL cut every longer stored title to its first 60 characters, without trailing blanks, and SHALL leave
other titles unchanged.

#### Scenario: Old long title
- **GIVEN** a stored collection with a 75-character title
- **WHEN** the database update runs
- **THEN** its title is the first 60 characters, without trailing blanks

#### Scenario: Direct call
- **GIVEN** an author calling the database directly
- **WHEN** they store a 61-character collection title
- **THEN** it is refused and nothing is stored

