# site-header Specification

## Purpose
The site header: how it scales with the viewport and how its navigation collapses into a menu on narrow screens.
## Requirements
### Requirement: Header scales with the viewport (FR-1)

The header's wordmark (the logo, visual-identity FR-1), navigation type, paddings and gaps SHALL grow with the viewport width from a floor at
320 px to their full size at 896 px: the logo from 32 to 40 px high, its name growing with it, side padding from 16 to 24 px, vertical
padding and gaps from 12 to 16 px. In the row, navigation labels SHALL go from 14 px at full size to no less
than 13 px; in the opened panel they SHALL be 16 px. All navigation items, «Выйти» included, SHALL have the same
type size. These header sizes are an exception to the small-text rule of FR-8. A navigation label SHALL NOT wrap onto a second line, and the page SHALL
have no horizontal scroll from 320 px.

#### Scenario: Wide screen
- **GIVEN** a viewport 1440 px wide
- **WHEN** any page renders
- **THEN** the wordmark and the navigation stand on one row at their full size

#### Scenario: Narrower row
- **GIVEN** an admin session
- **WHEN** the viewport is 640 px wide
- **THEN** the wordmark and all navigation items stand on one row, smaller than at 896 px, none wrapped

#### Scenario: Smallest phone
- **GIVEN** a viewport 320 px wide
- **WHEN** any page renders
- **THEN** the wordmark and the menu button stand on one row and the page does not scroll sideways

### Requirement: Collapsed navigation on narrow screens (FR-2)

Below 640 px (40em) the header SHALL show the wordmark at the left and a menu button at the right, and SHALL
hide the navigation until the button opens it. The button SHALL show only an icon (two bars; a cross while the
menu is open) and have the accessible name «Меню». The opened panel SHALL span the full viewport width under the
header and hold the same items as the wide header, in the same order, one per line from the page column's left
edge, each row at least 44 px tall. A link SHALL be activatable across its whole row; «Выйти» stays as wide as
its label. From 640 px there SHALL be no menu button. The 40em
breakpoint is 640 px at the default text size and moves with a larger browser text size. Below it, the header
items other requirements demand (auth FR-7, admin-moderation FR-20) are shown inside the opened menu. While the
session is loading or can't be checked, its empty placeholder takes no row in the menu.

#### Scenario: Closed by default
- **GIVEN** a viewport 390 px wide
- **WHEN** any page renders
- **THEN** a button «Меню» with `aria-expanded="false"` is shown and no navigation item is visible or reachable by Tab

#### Scenario: Open
- **GIVEN** a signed-in reader at 390 px
- **WHEN** they press «Меню»
- **THEN** «Наши авторы», «Мастерская поэта» and «Выйти» are shown one per line and the button has `aria-expanded="true"`

#### Scenario: Wide screen
- **GIVEN** a viewport 1024 px wide
- **WHEN** any page renders
- **THEN** the navigation is visible and there is no «Меню» button

### Requirement: Opening and closing the menu (FR-3)

The open menu SHALL close on a second press of «Меню», on Escape (focus returns to «Меню»), on a press outside
the header, on following one of its links, and whenever the page changes by any other way (the wordmark,
browser Back or Forward, leaving from the unsaved-changes dialog, the redirect after a sign-out). Escape SHALL close it
only while focus is in the header or on no element, so that Escape used elsewhere (a keyboard drag on the work
board) keeps its own meaning. Escape or a press inside an open dialog SHALL NOT close it. Pressing «Выйти» SHALL NOT close it
by itself; a successful sign-out SHALL close it and put focus on «Меню», and a failed one leaves it open.
The sign-out failure message SHALL stand on its own line under the header row, above the menu panel, at the
right edge from 40em and at the left edge below, and SHALL stay visible when the menu is closed.

#### Scenario: Escape
- **GIVEN** an open menu
- **WHEN** the reader presses Escape
- **THEN** the menu closes and «Меню» has focus

#### Scenario: Second press
- **GIVEN** an open menu
- **WHEN** the reader presses «Меню» again
- **THEN** the menu closes

#### Scenario: Back
- **GIVEN** a reader who came from `/` to `/authors` and opened the menu
- **WHEN** they use browser Back
- **THEN** `/` is shown with the menu closed

#### Scenario: Leaving from the dialog
- **GIVEN** a changed collection poems selection, an open menu and the leave dialog opened by a menu link
- **WHEN** the author presses «Выйти без сохранения»
- **THEN** the linked page opens with the menu closed

#### Scenario: Following a link
- **GIVEN** an open menu
- **WHEN** the reader follows «Наши авторы»
- **THEN** `/authors` opens and the menu is closed

#### Scenario: Press outside
- **GIVEN** an open menu
- **WHEN** the reader presses on the page content
- **THEN** the menu closes

#### Scenario: Wordmark
- **GIVEN** an open menu on `/authors`
- **WHEN** the reader follows the wordmark
- **THEN** `/` opens and the menu is closed

#### Scenario: Escape in a dialog
- **GIVEN** an open menu with the unsaved-changes dialog over it
- **WHEN** the author presses Escape
- **THEN** the dialog closes and the menu stays open

#### Scenario: Sign-out succeeds
- **GIVEN** an open menu of a signed-in reader on `/authors`
- **WHEN** they press «Выйти» and the sign-out succeeds
- **THEN** the menu closes, «Меню» has focus, and the reopened menu shows «Войти»

#### Scenario: Sign-out fails
- **GIVEN** an open menu of a signed-in reader
- **WHEN** they press «Выйти» and the sign-out fails
- **THEN** the menu stays open and the alert «Не удалось выйти. Попробуйте ещё раз.» is visible under the header row
- **AND** it is still visible after the menu is closed

### Requirement: Menu and unsaved changes (FR-4)

While a form guards unsaved changes, a link or «Выйти» in the open menu SHALL behave as in the wide header.
Closing the leave dialog SHALL leave the menu open and return focus to the item that opened the dialog.

#### Scenario: Blocked link
- **GIVEN** a changed edit form at 390 px and an open menu
- **WHEN** the author follows «Наши авторы» and then presses «Продолжить редактирование»
- **THEN** the page does not change, the menu is still open and «Наши авторы» has focus

#### Scenario: Stay instead of signing out
- **GIVEN** a changed edit form at 390 px and an open menu
- **WHEN** the author presses «Выйти» and then «Продолжить редактирование»
- **THEN** no sign-out request is sent, the menu is open and «Выйти» has focus

### Requirement: Menu motion (FR-5)

Below 40em the menu SHALL move on springs: the panel's background grows down from the header and settles after one
small overshoot, the items rise into place one after another, and the button's two bars meet and turn into a
cross. Closing plays it back, the last item leaving first. The springs (stiffness, damping) SHALL be: panel 240,
22; items 260, 22, starting 80 ms after the press and 50 ms apart on opening and 30 ms apart on closing; bars 380,
24. Opening and closing SHALL take effect at once for assistive technology and the keyboard when the menu opens;
a closing menu SHALL leave the tab order once it has finished moving. With reduced motion asked for, the menu and
its icon SHALL change at once. From 40em the menu does not open, close or slide; the hover of single items is interaction-styling FR-6.

#### Scenario: Opening
- **GIVEN** a closed menu at 390 px
- **WHEN** the reader presses «Меню»
- **THEN** the panel grows from under the header, the items rise in one after another and the bars become a cross

#### Scenario: Closed after moving
- **GIVEN** an open menu at 390 px
- **WHEN** the reader closes it and the movement ends
- **THEN** no navigation item is visible or reachable by Tab

#### Scenario: Reduced motion
- **GIVEN** a reader who asked for reduced motion
- **WHEN** they open or close the menu
- **THEN** it appears or disappears at once

### Requirement: One server-rendered navigation (NFR-1)

The navigation SHALL be rendered once, with the session read on the server as before; the collapsed and wide
layouts SHALL differ only by CSS. Routes SHALL keep their rendering modes.

#### Scenario: Build
- **GIVEN** the finished change
- **WHEN** `npm run build` runs
- **THEN** it succeeds and no route changes from static or partially prerendered to dynamic

