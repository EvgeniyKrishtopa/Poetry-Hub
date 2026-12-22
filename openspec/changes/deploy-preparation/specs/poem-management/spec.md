# Spec Delta

## MODIFIED Requirements

### Requirement: Field validation (FR-4)
Title, text, and genre SHALL be required; the illustration SHALL be optional. Title and text SHALL be measured in code points after every line break (`\r\n` or `\r`) is turned into `\n` and the value is trimmed — for the text, trimming removes leading empty lines and trailing whitespace only, so an indented first line keeps its indent; an indent step is two em spaces (U+2003) — the same in the counter, the server, and the database, and stored in that form: title at most 60, text at most 10000. A text that holds only whitespace counts as empty. The illustration SHALL follow the profile photo's rules (at most 4 × 1024 × 1024 bytes, PNG or JPEG by content; deploy-preparation FR-1 lowered it from 5 MB, and the illustration bucket's own 5 MiB limit stays). The form SHALL check these before sending, and the server SHALL check them again; the illustration is checked as soon as it is picked, and while its error is shown the form SHALL NOT send (the invalid file is never silently dropped to create the poem without it); an invalid submission SHALL write nothing and SHALL show the error under its field: «Обязательное поле.», «Не более 60 символов.», «Не более 10000 символов.», or the photo messages. Inputs SHALL NOT cap typing or truncate pastes.

#### Scenario: Empty form
- **GIVEN** the add form with every field empty and «—» selected
- **WHEN** the author submits
- **THEN** «Обязательное поле.» is shown under the title, the text, and the genre, nothing is sent to the server, and focus moves to the title input

#### Scenario: Whitespace only
- **GIVEN** a title of three spaces and a valid text and genre
- **WHEN** the author submits
- **THEN** «Обязательное поле.» is shown under the title

#### Scenario: Title too long
- **GIVEN** a title of 61 characters
- **WHEN** the author submits
- **THEN** «Не более 60 символов.» is shown under the title, and the input still holds all 61 characters

#### Scenario: Indented first line kept
- **GIVEN** a text whose first line starts with an indent step (two em spaces), preceded by one empty line
- **WHEN** the poem is created
- **THEN** the stored text starts with the indent step, without the empty line

#### Scenario: Line breaks count once
- **GIVEN** a text of 9 990 letters and 10 line breaks, sent as `\r\n` by the browser
- **WHEN** the author submits
- **THEN** the counter read «10000 / 10000», the poem is created, and its stored text holds `\n` line breaks only

#### Scenario: Title at the limit
- **GIVEN** a title of 60 characters, a text, and the genre «Без жанра»
- **WHEN** the author submits
- **THEN** the poem is created

#### Scenario: Text over the limit
- **GIVEN** a text of 10001 characters after trimming
- **WHEN** the editor renders and the author submits
- **THEN** the counter reads «10001 / 10000» in the danger colour and «Не более 10000 символов.» is shown under the text

#### Scenario: Illustration rules
- **GIVEN** the author picks an illustration that is a PNG of 4.5 × 1024 × 1024 bytes, or a GIF renamed to `.png`
- **WHEN** the file is picked, and then the author submits
- **THEN** right after the pick «Файл должен быть не больше 4 МБ.» or «Допустимы только изображения PNG или JPEG.» is shown under the illustration picker with no preview and with the button «Убрать иллюстрацию»; the submit sends nothing and nothing is created; the error goes away once the author picks a valid file or activates «Убрать иллюстрацию», and only then can the form be sent

#### Scenario: Server checks a bypassed form
- **GIVEN** a request to the create action with an empty title, sent without the browser check
- **WHEN** the server handles it
- **THEN** no poem is stored, no file is uploaded, the write limit is not counted, and the response names the title as required

#### Scenario: Genre removed meanwhile
- **GIVEN** the form was opened with the genre «Сонет», which is then deleted from Contentful and its cache expires
- **WHEN** the author submits with «Сонет» selected
- **THEN** «Этот жанр больше недоступен. Выберите другой.» is shown under the genre, and nothing is created
- **AND** «Сонет» is no longer an option, «—» is selected, and every other field keeps its value

