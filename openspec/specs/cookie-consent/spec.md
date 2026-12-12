# cookie-consent Specification

## Purpose
TBD - created by archiving change add-cookie-consent. Update Purpose after archive.
## Requirements
### Requirement: Panel until the visitor answers (FR-1)
Every page under the root layout SHALL show the consent panel while the request carries no valid answer (FR-3). The panel SHALL be a region named «Файлы cookie» fixed to the bottom of the viewport, out of the page's flow, so it never moves the footer or any other content (owner, 2026-12-11), holding a visible heading «Файлы cookie» that names it, the consent text, a link «Политика конфиденциальности» to `/privacy` (left out on `/privacy` itself, where it would point to the page already open; owner, 2026-12-11), and the buttons «Принять все» and «Только необходимые», both drawn alike as the `primary` button, so neither answer stands out over the other. It SHALL NOT be modal: the page stays readable and operable. On a 390×844 viewport it SHALL be no taller than half of the viewport.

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

#### Scenario: On the privacy page (ui-polish-and-theme-switcher FR-14)
- **GIVEN** no answer
- **WHEN** `/privacy` is opened
- **THEN** the panel shows the consent text and both buttons, and no link to `/privacy`

#### Scenario: Panel appears without moving the page (ui-polish-and-theme-switcher FR-14)
- **GIVEN** the visitor has scrolled down and answered
- **WHEN** they activate «Настройки cookie» and the panel comes back
- **THEN** the page does not scroll

#### Scenario: Footer stays put (ui-polish-and-theme-switcher FR-14)
- **GIVEN** a page shorter than the viewport
- **WHEN** the panel is shown or answered
- **THEN** the footer stays at the bottom of the page in both cases, and the panel covers it only while it is shown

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
When saving or removing the answer fails, the page SHALL stay, with no error screen (the panel, which slid away as the save began, slides back), and show a danger alert «Не удалось сохранить выбор. Проверьте соединение и попробуйте ещё раз.»: in the panel at its very top, across its whole column and above its heading, and for the footer's control next to it. The control used SHALL be usable again. While a request runs, that control's buttons SHALL be disabled. A disabled footer button SHALL be dimmed, the one exception to its link look. The alert SHALL be removed as soon as the next attempt starts, and shown again only if that attempt fails.

#### Scenario: No connection
- **GIVEN** the panel is shown and the browser has gone offline
- **WHEN** the visitor activates «Принять все»
- **THEN** the panel comes back with the alert above its heading, and its buttons are enabled again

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

### Requirement: The panel slides (ui-polish-and-theme-switcher FR-4)
The panel SHALL slide up into place when it appears and slide down out of view when the visitor answers it. If the
save fails it SHALL slide back with the failure alert (Failed save, FR-5). Each slide takes 0.3 s, and the panel
SHALL NOT be removed before its slide down has finished, however fast the save is. Under reduced motion it SHALL appear and
disappear without movement (ui-polish-and-theme-switcher NFR-1).

#### Scenario: Answer
- **GIVEN** the panel is shown
- **WHEN** the visitor answers it
- **THEN** it slides down and is gone

#### Scenario: Fast save
- **GIVEN** the save finishes in less than 0.3 s
- **WHEN** the visitor answers
- **THEN** the panel finishes sliding down before it is removed

#### Scenario: Reopened from settings
- **GIVEN** the visitor has answered
- **WHEN** they activate «Настройки cookie»
- **THEN** the panel slides up and receives focus

#### Scenario: Save fails
- **GIVEN** the browser is offline
- **WHEN** the visitor answers
- **THEN** the panel comes back with the alert and its controls enabled

#### Scenario: Reduced motion
- **GIVEN** reduced motion is requested
- **WHEN** the panel appears or is answered
- **THEN** nothing moves

### Requirement: Close button (ui-polish-and-theme-switcher FR-5)
The panel SHALL have an icon button with the accessible name «Закрыть» at the right end of the heading's row, after the two answers in tab order. The failure alert stays
above the heading and the button. Activating it SHALL do
exactly what «Только необходимые» does, the failure case and the focus rule included.

#### Scenario: Close
- **GIVEN** a first visit
- **WHEN** the visitor activates «Закрыть»
- **THEN** the panel disappears and `cookie_consent` holds an answer refusing analytics

#### Scenario: Keyboard
- **GIVEN** the panel is focused
- **WHEN** the visitor tabs past the two answers and presses Enter on «Закрыть»
- **THEN** the same answer is saved (ui-polish-and-theme-switcher NFR-5)

#### Scenario: Smallest phone
- **GIVEN** a 320 px viewport
- **WHEN** the panel is shown
- **THEN** «Закрыть» overlaps no text and the page does not scroll sideways

### Requirement: The panel stands out (ui-polish-and-theme-switcher FR-6)
The panel SHALL stay light in the light theme (owner, 2026-12-11, replacing the inverted look of the approved
mockup): the card fill (`--card-bg`, white in the light theme), the text colour as its text, a line and a shadow
along its top edge. Text, links and buttons SHALL meet visual-identity NFR-2 contrast on it
(ui-polish-and-theme-switcher NFR-4).

#### Scenario: Over a section band
- **GIVEN** the panel over a tinted home section, in each theme
- **WHEN** the visitor looks at the page
- **THEN** the panel's edge and fill are distinct from the section behind it

