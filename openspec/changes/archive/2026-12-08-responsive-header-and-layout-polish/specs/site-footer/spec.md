## MODIFIED Requirements

### Requirement: Footer links (FR-3)
The footer SHALL contain a navigation landmark named «Информация о проекте» holding, in this order: the link «О проекте» to `/about`, the link «Политика конфиденциальности» to `/privacy`, the «Связаться с нами» button that opens the contact dialog (`contact-form` FR-1), and the «Настройки cookie» button (`cookie-consent` FR-4). The footer SHALL render both buttons itself, through their features' public APIs, and they SHALL look exactly like the two links, using the same exported link class; while its request runs, «Настройки cookie» is dimmed (`cookie-consent` FR-5). «О проекте» SHALL open the `/about` page (`about-page` FR-1) and «Политика конфиденциальности» the `/privacy` page (`privacy-policy-page` FR-1), each with HTTP 200. No footer item SHALL link to `/contact`. The navigation's items SHALL be laid out by viewport width (owner's decision, 2026-12-08): below 420 px one per line, left-aligned; from 420 px and below 900 px in two columns, two items each, filled row by row in the order above, each item left-aligned in its column, each column as wide as its longest label so that no label wraps, with 16 px between the columns and between the rows; from 900 px in one row at the column's right edge, wrapping an item to the next line only if it does not fit. The widths 420 and 900 px are those at the default text size: the switches are set in em (26.25em and 56.25em), so with larger browser text they come at wider screens. The copyright notice keeps its place (owner's decision, 2026-12-08): below 600 px above the navigation, from 600 px at the left with the navigation at the right edge, in one, two columns or one row alike. One exception below 900 px (56.25em; owner's decision, 2026-12-08): where the notice and the navigation do not fit side by side, as at 600 px once the notice holds a range of years, or with larger browser text, the notice SHALL stand above the navigation, both at the left, with no horizontal scroll and nothing past the column. The failed-save alert of «Настройки cookie» SHALL take a row under all items; in two columns it SHALL be exactly as wide as the two columns, its text wrapping, and in one column and in the row it stays as today.

#### Scenario: Links, order, and targets
- **GIVEN** the footer renders
- **WHEN** the navigation landmark «Информация о проекте» is queried
- **THEN** it holds exactly two links, in order, «О проекте» with `href="/about"` and «Политика конфиденциальности» with `href="/privacy"`
- **AND** after them, the button «Связаться с нами» with `aria-haspopup="dialog"`, then the button «Настройки cookie», both carrying the same link class as the two links
- **AND** no element in the footer has `href="/contact"`

#### Scenario: Following the about link
- **GIVEN** the app is running with valid Contentful settings
- **WHEN** the reader activates «О проекте» in the footer
- **THEN** the about page's title from Contentful is shown
- **AND** a direct document request for `/about` answers with status 200

#### Scenario: Following the privacy policy link
- **GIVEN** the app is running with valid Contentful settings
- **WHEN** the reader activates «Политика конфиденциальности» in the footer
- **THEN** the privacy policy's title from Contentful is shown
- **AND** a direct document request for `/privacy` answers with status 200

#### Scenario: Items on a phone
- **GIVEN** a 390 px wide viewport
- **WHEN** a page is opened
- **THEN** the four footer navigation items stand one under another, aligned on the left

#### Scenario: Items on a medium screen
- **GIVEN** a 420 px or an 899 px wide viewport
- **WHEN** a page is opened
- **THEN** «О проекте» and «Политика конфиденциальности» share the first row, «Связаться с нами» and «Настройки cookie» the second
- **AND** the two columns' items share their left edges, and the rows are 16 px apart

#### Scenario: No room beside the notice
- **GIVEN** a 600 px wide viewport and the notice «© 2026–2027 Поэтический Хаб»
- **WHEN** a page is opened
- **THEN** the notice stands above the two columns, both starting at the column's left edge
- **AND** nothing in the footer passes the column's right edge

#### Scenario: Items on a wide screen
- **GIVEN** a 900 px wide viewport
- **WHEN** a page is opened
- **THEN** the four footer navigation items share one row
