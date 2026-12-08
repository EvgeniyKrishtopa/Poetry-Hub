# cookie-consent Specification

## Purpose
TBD - created by archiving change add-cookie-consent. Update Purpose after archive.
## Requirements
### Requirement: Panel until the visitor answers (FR-1)
Every page under the root layout SHALL show the consent panel while the request carries no valid answer (FR-3). The panel SHALL be a region named «Файлы cookie» kept visible at the bottom of the viewport while the page scrolls, holding a visible heading «Файлы cookie» that names it, the consent text, a link «Политика конфиденциальности» to `/privacy`, and the buttons «Принять все» and «Только необходимые», both in the `primary` button variant. It SHALL NOT be modal: the page stays readable and operable. On a 390×844 viewport it SHALL be no taller than half of the viewport.

The consent text SHALL be: «Мы используем cookie. Необходимые нужны для входа в аккаунт и защиты сайта и работают всегда. Аналитические помогают понять, как читают сайт, и включаются только с вашего разрешения.»

#### Scenario: First visit
- **GIVEN** a browser with no `cookie_consent` cookie
- **WHEN** it opens `/`
- **THEN** the region «Файлы cookie» is shown with the consent text, the link to `/privacy`, and both buttons
- **AND** no `cookie_consent` cookie has been set

#### Scenario: Phone height
- **GIVEN** a 390×844 viewport and no answer
- **WHEN** a page is opened
- **THEN** the panel is at most 422 px tall

#### Scenario: Larger browser text (added by defect fix)
- **GIVEN** no answer, a browser default text size of 24 px or 32 px, and a viewport 600, 768 or 900 px wide
- **WHEN** a page is opened
- **THEN** nothing in the panel reaches past the viewport's width, and each button label is on one line

#### Scenario: Page stays usable
- **GIVEN** the panel is shown
- **WHEN** the visitor follows «Политика конфиденциальности» in the panel
- **THEN** `/privacy` opens, the panel is still shown, and the end of the page content and the footer can be scrolled fully into view above it

### Requirement: Saving the answer (FR-2)
«Принять все» SHALL store an answer that allows analytics; «Только необходимые» SHALL store one that refuses it. After a successful save the panel SHALL disappear without a page reload, and SHALL stay hidden on later requests, including after the browser is closed and reopened, until the answer expires or is withdrawn. Either answer SHALL leave sign-in and every other feature working. When the visitor reached the panel through «Настройки cookie» (FR-4, whether it reappeared or was already on screen), focus SHALL return to that button after the save; after an answer to a panel shown any other way, focus SHALL NOT be moved and the page SHALL NOT scroll.

#### Scenario: Accept all
- **GIVEN** the panel is shown
- **WHEN** the visitor activates «Принять все»
- **THEN** the panel disappears without a reload, and `cookie_consent` holds an answer allowing analytics
- **AND** after a reload the panel is not shown

#### Scenario: Panel not opened from settings
- **GIVEN** a first visit, scrolled to the middle of a long page
- **WHEN** the visitor answers the panel
- **THEN** focus is not moved to any control and the scroll position does not change

#### Scenario: Return after focusing the shown panel
- **GIVEN** the panel is shown and the visitor activates «Настройки cookie»
- **WHEN** they then answer the panel
- **THEN** focus returns to «Настройки cookie»

#### Scenario: Browser restart
- **GIVEN** an answer has been saved
- **WHEN** the browser is closed, reopened within 180 days, and a page is opened
- **THEN** the panel is not shown

#### Scenario: Necessary only
- **GIVEN** the panel is shown to a visitor who is not signed in
- **WHEN** the visitor activates «Только необходимые» and then signs in
- **THEN** `cookie_consent` holds an answer refusing analytics, the sign-in succeeds, and the panel is not shown

#### Scenario: Typed input survives
- **GIVEN** the panel is shown on `/login` and the email field holds text
- **WHEN** the visitor answers the panel
- **THEN** the field still holds the text

### Requirement: What counts as a valid answer (FR-3)
A stored answer SHALL be valid only when it holds exactly the fields of NFR-1, each well-formed (the time of the answer a real ISO 8601 date-time), and its consent version equals the current one. A missing, unreadable, or other-version value SHALL be treated as no answer: the panel is shown and analytics counts as refused.

#### Scenario: Junk value
- **GIVEN** the `cookie_consent` cookie holds `abc`
- **WHEN** a page is requested
- **THEN** the page renders normally with the panel

#### Scenario: Malformed or extra field
- **GIVEN** the cookie holds the current version and an analytics decision, but the time of the answer is `x`, or one extra field is present
- **WHEN** a page is requested
- **THEN** the panel is shown

#### Scenario: Older version
- **GIVEN** the cookie holds a well-formed answer with a version other than the current one
- **WHEN** a page is requested
- **THEN** the panel is shown

### Requirement: Changing the answer (FR-4)
The footer button «Настройки cookie» SHALL remove the stored answer, after which the panel SHALL be shown again and receive keyboard focus, without a page reload. While the panel is already on screen, activating it SHALL only move focus to the panel, sending nothing to the server, so it works offline too.

#### Scenario: Withdraw and answer again
- **GIVEN** the visitor has accepted all
- **WHEN** they activate «Настройки cookie»
- **THEN** the `cookie_consent` cookie is gone, the panel is shown and focused
- **AND** activating «Только необходимые» stores a refusal and returns focus to «Настройки cookie»

#### Scenario: Panel already on screen, offline
- **GIVEN** the panel is shown and the browser has gone offline
- **WHEN** the visitor activates «Настройки cookie»
- **THEN** the panel receives focus, no request is sent, and no alert appears

### Requirement: Failed save (FR-5)
When saving or removing the answer fails, the page SHALL stay as it is, with no error screen, and show a danger alert «Не удалось сохранить выбор. Проверьте соединение и попробуйте ещё раз.»: in the panel at its very top, across its whole column and above its heading, and for the footer's control next to it. The control used SHALL be usable again. While a request runs, that control's buttons SHALL be disabled. A disabled footer button SHALL be dimmed, the one exception to its link look. The alert SHALL be removed as soon as the next attempt starts, and shown again only if that attempt fails.

#### Scenario: No connection
- **GIVEN** the panel is shown and the browser has gone offline
- **WHEN** the visitor activates «Принять все»
- **THEN** the panel stays with the alert above its heading, and both buttons are enabled again

#### Scenario: Failed reset
- **GIVEN** the visitor has answered, the panel is hidden, and the browser has gone offline
- **WHEN** they activate «Настройки cookie»
- **THEN** the page stays, the alert appears next to that button, and the button is enabled again

#### Scenario: While a request runs
- **GIVEN** a save or a reset is in progress
- **WHEN** the control is inspected
- **THEN** its buttons are disabled, and a disabled footer button is dimmed

#### Scenario: Retry
- **GIVEN** the failure alert is shown
- **WHEN** the visitor tries again
- **THEN** the alert is removed while the request runs, and returns only if it fails again

### Requirement: Consent cookie (NFR-1)
The answer SHALL be kept in a first-party cookie `cookie_consent`: `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` in production, lifetime 180 days from the answer. It SHALL hold only the consent version, whether analytics is allowed, and the time of the answer. A choice other than the two offered SHALL be rejected without writing a cookie.

#### Scenario: Attributes and content
- **GIVEN** a production build
- **WHEN** an answer is saved
- **THEN** the cookie has the attributes above and holds no identifier of the visitor

#### Scenario: Unknown choice
- **GIVEN** a request to the save action with a choice that is neither of the two
- **WHEN** it is handled
- **THEN** no cookie is written

### Requirement: No analytics before permission (NFR-2)
This change SHALL load no analytics or metrics script and write no cookie besides `cookie_consent` and those the site already writes.

#### Scenario: Network on first visit
- **GIVEN** a browser with no cookies
- **WHEN** it opens `/` and accepts all
- **THEN** no request goes to an analytics host and the only new cookie is `cookie_consent`

### Requirement: Pages stay prerendered (NFR-3)
The stored answer SHALL be read at request time inside its own streaming boundary, so no page becomes fully dynamic because of it and a build without environment variables succeeds.

#### Scenario: Build
- **GIVEN** no environment variables are set
- **WHEN** `npm run build` runs
- **THEN** it succeeds and `/`, `/privacy`, and `/about` are not marked `ƒ`

