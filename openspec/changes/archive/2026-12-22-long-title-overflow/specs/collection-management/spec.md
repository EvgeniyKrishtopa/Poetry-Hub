# Spec Delta

## MODIFIED Requirements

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

## ADDED Requirements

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
