# layout-consistency Specification

## Purpose
The layout rules every page shares: one page column, sizes that shrink on narrow screens and are defined once, and buttons as wide as their labels.
## Requirements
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

### Requirement: Long words wrap (pre-deploy-bug-fixes FR-3)

No page SHALL scroll horizontally because an author's text holds a long word without spaces: a poem title or
text, a collection title or description, or an author's name or «about» text breaks onto the next line instead, in headings, cards, lists, the breadcrumb trail,
notices and dialogs. Where a line cap applies, the wrapped text ends with «…» at the cap. A button's label still SHALL NOT wrap.

#### Scenario: Long poem title on a phone
- **GIVEN** a poem whose title is one 60-letter word
- **WHEN** its public page and its owner's page are opened at 320 px and at 390 px
- **THEN** the title wraps and the page does not scroll sideways

#### Scenario: Long author name and collection title
- **GIVEN** an author whose first and last names are 60 letters each without spaces, and their collection whose
  title is one 60-letter word
- **WHEN** the author, collection, poem and home pages that show them are opened at 320 px and at 390 px
- **THEN** none scrolls sideways

#### Scenario: Ordinary text is unchanged
- **GIVEN** titles and names made of ordinary words
- **WHEN** any page is opened at 320 px and at 896 px
- **THEN** no word that fits its line whole is broken (a word wider than its line may be), and buttons keep
  their labels on one line

### Requirement: Home titles and names take two lines (long-title-overflow FR-4)
On `/` a poem title and an author name SHALL take at most 2 lines, ending with «…» when longer: in the featured
poem cards, the author cards and the latest publications list.

#### Scenario: Long title in a featured card
- **GIVEN** a featured poem whose title needs 3 lines in its card
- **WHEN** `/` is opened at 320 px and at 896 px
- **THEN** the title takes 2 lines ending with «…», and the card's link name still holds the whole title

#### Scenario: Long name on an author card
- **GIVEN** an author whose name needs 3 lines in the card
- **WHEN** `/` is opened at 320 px
- **THEN** the name takes 2 lines ending with «…»

#### Scenario: Latest publications
- **GIVEN** a latest poem with a long title and a long author name
- **WHEN** `/` is opened at 320 px
- **THEN** each takes at most 2 lines, and hovering or focusing the title still shifts it and shows its focus ring

#### Scenario: Short title
- **GIVEN** a title that fits one line
- **WHEN** `/` is opened
- **THEN** it is shown whole, without «…»

### Requirement: Title lists take two lines (long-title-overflow FR-5)
In the lists of the author page (poems, collections and their poems), both collection pages (the public one and the owner's), the owner's poem and
collection board and the collection poems selection, each title SHALL take at most 2 lines, ending with «…» when
longer. The drag handle and the checkbox SHALL keep their size.

#### Scenario: Long title on the author page
- **GIVEN** a poem and a collection whose titles need 3 lines at 320 px
- **WHEN** the author page is opened
- **THEN** each takes 2 lines ending with «…»

#### Scenario: Both collection pages
- **GIVEN** a collection holding a poem whose title needs 3 lines at 320 px
- **WHEN** its public page and its owner's page are opened
- **THEN** on each the poem title takes 2 lines ending with «…»

#### Scenario: Owner's board and selection
- **GIVEN** the same titles
- **WHEN** `/account/poems` and the collection poems selection are opened at 320 px
- **THEN** each title takes at most 2 lines, the handle and checkbox are not squeezed, and nothing scrolls sideways

### Requirement: Breadcrumb labels take one line (long-title-overflow FR-6)
Each label of the breadcrumb trail SHALL take at most 1 line, ending with «…» when longer. The trail itself may
still wrap between labels. Pointing at a label SHALL show its whole text.

#### Scenario: Long current title on a phone
- **GIVEN** a poem with a 60-character title of ordinary words
- **WHEN** its page is opened at 320 px
- **THEN** the title's crumb takes one line ending with «…» and nothing scrolls sideways

#### Scenario: Pointing at a cut label
- **GIVEN** a crumb cut with «…»
- **WHEN** the pointer rests on it
- **THEN** its whole text is shown

#### Scenario: Long parent label
- **GIVEN** an author with a very long name
- **WHEN** their poem page is opened at 320 px
- **THEN** the author's crumb takes one line ending with «…» and still leads to the author

### Requirement: Headings are balanced and whole (long-title-overflow FR-7)
The large heading that names a poem, a collection or an author (the poem's public and owner's pages, both collection
pages, the author page) SHALL show the whole text, never cut, with lines of balanced length where the browser
supports it.

#### Scenario: Two-line poem heading
- **GIVEN** a title that needs two lines
- **WHEN** the poem page is opened
- **THEN** the whole title is shown and the lines are of similar length

#### Scenario: Collection and author headings
- **GIVEN** a long collection title and a long author name
- **WHEN** both collection pages and the author page are opened at 320 px
- **THEN** each heading is shown whole in balanced lines and nothing scrolls sideways

### Requirement: Cut text stays readable to assistive technology (long-title-overflow NFR-1)
A line cap SHALL be visual only: the page SHALL still contain the whole title or name.

#### Scenario: Accessible name
- **GIVEN** a title cut on screen
- **WHEN** the link's accessible name is read
- **THEN** it holds the whole title

