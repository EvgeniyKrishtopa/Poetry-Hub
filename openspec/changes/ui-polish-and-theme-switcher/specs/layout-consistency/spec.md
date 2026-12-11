# Spec Delta

## ADDED Requirements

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

## MODIFIED Requirements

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
