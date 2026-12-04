# Spec Delta

## MODIFIED Requirements

### Requirement: Footer links (FR-3)
The footer SHALL contain a navigation landmark named «Информация о проекте» holding, in this order: the link «О проекте» to `/about`, the link «Политика конфиденциальности» to `/privacy`, the «Связаться с нами» button that opens the contact dialog (`contact-form` FR-1), and the «Настройки cookie» button (`cookie-consent` FR-4). The footer SHALL render both buttons itself, through their features' public APIs, and they SHALL look exactly like the two links, using the same exported link class; while its request runs, «Настройки cookie» is dimmed (`cookie-consent` FR-5). «О проекте» SHALL open the `/about` page (`about-page` FR-1) and «Политика конфиденциальности» the `/privacy` page (`privacy-policy-page` FR-1), each with HTTP 200. No footer item SHALL link to `/contact`. Below 600 px the navigation's items SHALL stand one per line, left-aligned; from 600 px they stay in a wrapping row.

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
