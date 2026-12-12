# layout-consistency Specification

## Purpose
The layout rules every page shares: one page column, sizes that shrink on narrow screens and are defined once, and buttons as wide as their labels.
## Requirements
### Requirement: A button is as wide as its label (FR-5)

Every button and button-styled link SHALL be only as wide as its content and padding, at every viewport width.
It SHALL NOT stretch to the width of its container. Form inputs keep their width. The action buttons of a
dialog and the cookie panel's answers SHALL stand in a row that wraps when they do not fit, set against the right
edge at every width. One exception: below 47.5em (760 px at the default text size) the cookie panel's two answers SHALL stand one above the other,
at the panel's left edge, both as wide as the longer of the two.

#### Scenario: Equal cookie answers on a phone
- **GIVEN** `/` at 390 px and no stored cookie answer
- **WHEN** the cookie panel renders
- **THEN** «Принять все» and «Только необходимые» have the same width, narrower than the panel, and start at the same left edge as the panel's heading

#### Scenario: Sign-in form
- **GIVEN** `/login` at 1440 px
- **WHEN** the form renders
- **THEN** «Войти» and «Войти через Google» are as wide as their content plus padding

#### Scenario: Phone
- **GIVEN** a viewport 390 px wide and no stored cookie answer
- **WHEN** `/` renders
- **THEN** «Читать произведения», the second hero button, «Принять все» and «Только необходимые» are each narrower than their column

#### Scenario: Stacked dialog actions
- **GIVEN** the unsaved-changes sign-out dialog at 390 px
- **WHEN** it opens
- **THEN** each button is as wide as its label plus padding, and each line of buttons ends at the dialog's right content edge

### Requirement: The cookie panel's answers stand under its text (FR-10)

At every width the cookie panel's consent text SHALL span the panel's column, its heading the column less the close
button at the right end of its row, and the privacy link
(as wide as its label) and the two answers SHALL stand under them, never beside them. From 760 px at the default
text size (47.5em, so later with larger browser text) the answers SHALL stand in a row, wrapping only if they do
not fit, that ends at the column's right edge; below it they stand as FR-5 says. A failed-save notice stays above
the heading.

#### Scenario: Wide panel
- **GIVEN** `/` at 1440 px and no stored cookie answer
- **WHEN** the cookie panel renders
- **THEN** the consent text's box is as wide as the column's content, both answers start below the privacy link in one row, and the row ends at the column's right edge

#### Scenario: Narrow panel
- **GIVEN** `/` at 390 px and no stored cookie answer
- **WHEN** the cookie panel renders
- **THEN** the answers stand below the privacy link, one above the other at the left edge with equal widths

### Requirement: One page column (FR-6)

On every page the header, the breadcrumb trail, the page content, the home page's sections, the cookie panel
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

### Requirement: Sizes shrink on narrow screens (FR-8)

Headings, large text, button text and padding, page paddings and the gaps between sections SHALL shrink smoothly
as the viewport narrows from 896 px to 320 px, and SHALL keep today's sizes from 896 px up, except button text:
a regular button's type SHALL be 14 px at every width (approved mockup). The home page's
section headings, hero and section gaps, whose largest sizes start at 1024 px, SHALL shrink from 1024 px
instead. Three spacings follow the approved mockup instead of the earlier sizes (owner's decision, 2026-12-05):
the space above the breadcrumb trail and under the headings of the home's about and latest sections is 24 px
from 896 px up, and the closing invitation's frame is padded 64 px above and below and 32 px at the sides.
Body text and small text SHALL NOT shrink, a text input's type SHALL stay at least 16 px, and a button
SHALL be at least 40 px tall.

At 320 px the sizes SHALL be, from today's largest: page title 36 to 24 px; the `text-4xl`, `text-3xl`,
`text-2xl`, `text-xl` and `text-lg` steps 36, 30, 24, 20 and 18 to 28, 24, 20, 18 and 16 px; page side padding
24 to 16 px; page vertical padding 64 to 32 px; block gaps 32 to 20 px; hero title 64 to 30 px; section heading
36 to 24 px and its large size 40 to 28 px; section gap 96 to 48 px; hero vertical padding 128 to 48 px; large
button type 16 to 14 px. Existing 24 px gaps shrink to 16 px; gaps of 16 px and less stay.

#### Scenario: Heading on a phone
- **GIVEN** any page with a heading
- **WHEN** it is viewed at 320 px and at 896 px
- **THEN** the heading's font and the page's side padding are smaller at 320 px

#### Scenario: Button on a phone
- **GIVEN** `/` at 320 px
- **WHEN** «Читать произведения» renders
- **THEN** its font and padding are smaller than at 896 px, its height is at least 40 px and its label is on one line

#### Scenario: Inputs
- **GIVEN** `/login` at 320 px
- **WHEN** the fields render
- **THEN** their type is at least 16 px

#### Scenario: Desktop
- **GIVEN** any page at 1440 px
- **WHEN** it renders
- **THEN** its heading and large button font sizes equal the sizes before this change, and a regular button's type is 14 px

#### Scenario: Home headings
- **GIVEN** `/`
- **WHEN** it is viewed at 320 px, 768 px and 1024 px
- **THEN** the hero title and the section headings grow at each step

### Requirement: Every page is checked (FR-9)

Every route of the app, in each session role that can open it, SHALL be checked at 320, 390, 640, 896 and
1440 px. On each there SHALL be no horizontal scroll, no clipped or overlapping content, and no break of FR-5,
FR-6 or FR-8.

#### Scenario: Page check
- **GIVEN** the finished change running locally
- **WHEN** each route is opened at each width
- **THEN** the check table records a pass for every one, or a finding recorded in `docs/deferred.md` that is outside these rules

### Requirement: Sizes are defined once (NFR-2)

Fluid text sizes and column paddings shared by several components SHALL be defined as tokens in
`globals.css`, not repeated per component. A ramp only one component uses (the header) stays in
that component's CSS Module.

#### Scenario: Token source
- **GIVEN** the finished change
- **WHEN** the page containers and headings are inspected
- **THEN** their fluid values come from the shared tokens

### Requirement: The captcha is centred (ui-polish-and-theme-switcher FR-12)
In every form that shows a captcha widget (sign-in, sign-up, the contact dialog), the widget's box SHALL be centred
horizontally in the form's column, at every viewport width. Where the column is at least 300 px wide, the widget is the
normal one (300 × 65 px). Where it is narrower, the widget SHALL be Cloudflare's compact one (150 × 140 px), so that
nothing reaches past the column and neither the page nor the dialog scrolls sideways. The size is chosen when the widget
is shown; one already on screen keeps it. The failure notice keeps its place, and the controls under the widget move
down only by the compact widget's extra height.

#### Scenario: Sign-in form on a wide screen
- **GIVEN** `/login` at 1440 px
- **WHEN** the captcha widget is shown
- **THEN** the space left of its box equals the space right of it within the form's column

#### Scenario: Smallest phone
- **GIVEN** `/signup` at 320 px
- **WHEN** the captcha widget is shown
- **THEN** it is the compact one, centred in the column, and the page does not scroll sideways

#### Scenario: Contact dialog on a small phone
- **GIVEN** the contact dialog at 320 px
- **WHEN** the captcha widget is shown
- **THEN** it is the compact one, centred inside the dialog, and the dialog does not scroll sideways

