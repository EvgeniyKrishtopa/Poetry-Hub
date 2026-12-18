# Spec Delta

## MODIFIED Requirements

### Requirement: One page column (FR-6)

On every page the header, the breadcrumb trail, the page content, the home page's sections
and the footer SHALL share one column, at most 896 px wide including its side padding: their leftmost content
SHALL start at the same horizontal position, and content set against the right side SHALL end at the same
position. A narrow form SHALL start at the column's left edge, except the sign-in and sign-up forms: they stand in
the middle of the page, with their submit button, the line under it, the Google button and the text under that
centred in the form (owner's decision, 2026-12-05). A borderless button or link at a column edge
SHALL align its text with that edge. The hero photo stays full width, and blocks designed as centred (the hero
text and buttons, the closing invitation, the sign-in and sign-up forms) stay centred in the column. Below 896 px
the closing invitation's frame SHALL span the viewport's full width, with no side borders and no rounded corners;
its content keeps its own side padding (owner's decision, 2026-12-05).

Below 50em (800 px at the default text size) a row of actions that holds borderless buttons SHALL stand as a
column, each button on its own line, with every label — borderless or filled — starting where its button's place
at the column's left edge puts it: a borderless label on the edge itself (owner's decision, 2026-12-08). From
50em up the row stays a row. This covers the account page, «Мои произведения», a collection's own page, the two links above the admin's user
list, the admin's actions under a poem and under a public collection, the save row of the poem and collection edit
forms and the poem edit form's illustration row. The rows inside a user's or a case's card in the admin lists are
not covered: they keep their own offset. In the home curation lists the row's box starts and ends at the
column's edges, and the text of «Убрать» ends at the right edge.

#### Scenario: Stacked actions on a phone
- **GIVEN** `/account` at 390 px for a public author
- **WHEN** it renders
- **THEN** the three links stand one under another, and the text of «Открыть публичную страницу» and «Управление произведениями» starts at the heading's left edge

#### Scenario: Actions on a wide screen
- **GIVEN** `/account` at 896 px for a public author
- **WHEN** it renders
- **THEN** the three links stand in one row

#### Scenario: Home curation row
- **GIVEN** `/admin/home` at 390 px with a chosen poem
- **WHEN** it renders
- **THEN** the drag handle's box starts at the column's left edge and the text of «Убрать» ends at its right edge

#### Scenario: Invitation on a narrow screen
- **GIVEN** `/` at 320 or 768 px, for a visitor who is not signed in
- **WHEN** the closing invitation renders
- **THEN** its frame starts at the viewport's left edge and ends at its right edge, and nothing scrolls sideways

#### Scenario: Invitation on a wide screen
- **GIVEN** `/` at 1440 px, for a visitor who is not signed in
- **WHEN** the closing invitation renders
- **THEN** its framed, rounded block spans the column, inside the column's side padding

#### Scenario: Sign-in page
- **GIVEN** `/login` at 1440 px
- **WHEN** it renders
- **THEN** the wordmark, the trail and the footer's first item share one left edge
- **AND** the form, with its heading «Вход» and fields starting at one left edge, stands in the middle of the page
- **AND** «Войти», «Войти через Google» and the texts under them are centred in the form

#### Scenario: Home page
- **GIVEN** `/` at 1440 px with featured poems and authors
- **WHEN** it renders
- **THEN** the wordmark, the section headings, the first cards and the footer's first item share one left edge, and the last header item, the last cards and the last footer item share one right edge

#### Scenario: Borderless button
- **GIVEN** `/` at 390 px
- **WHEN** the about section renders
- **THEN** the text of «Подробнее о проекте» starts at the same position as its heading

#### Scenario: Header's right edge
- **GIVEN** a signed-in reader at 1440 px
- **WHEN** a page renders
- **THEN** the text of «Выйти» ends at the column's right edge

#### Scenario: Home cards
- **GIVEN** `/` at 1440 px with four featured poems and four authors
- **WHEN** it renders
- **THEN** each grid shows two cards per row, and its outer edges are the column's edges

## REMOVED Requirements

### Requirement: A button is as wide as its label (FR-5)
**Reason**: Its exception and one scenario describe the removed cookie panel.
**Migration**: Replaced by "Buttons are as wide as their labels (FR-5)".

### Requirement: The cookie panel's answers stand under its text (FR-10)
**Reason**: The cookie panel is removed.
**Migration**: None.

## ADDED Requirements

### Requirement: Buttons are as wide as their labels (FR-5)

Every button and button-styled link SHALL be only as wide as its content and padding, at every viewport width.
It SHALL NOT stretch to the width of its container. Form inputs keep their width. The action buttons of a
dialog SHALL stand in a row that wraps when they do not fit, set against the right
edge at every width.

#### Scenario: Sign-in form
- **GIVEN** `/login` at 1440 px
- **WHEN** the form renders
- **THEN** «Войти» and «Войти через Google» are as wide as their content plus padding

#### Scenario: Phone
- **GIVEN** a viewport 390 px wide
- **WHEN** `/` renders
- **THEN** «Читать произведения» and the second hero button are each narrower than their column

#### Scenario: Stacked dialog actions
- **GIVEN** the unsaved-changes sign-out dialog at 390 px
- **WHEN** it opens
- **THEN** each button is as wide as its label plus padding, and each line of buttons ends at the dialog's right content edge
