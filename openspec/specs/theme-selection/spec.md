# theme-selection Specification

## Purpose
Let every visitor switch between the light and dark theme from the header, follow the device setting until they do, and keep their choice on later visits without a flash of the other theme.
## Requirements
### Requirement: Theme toggle (FR-8)
The header SHALL offer a theme toggle button on every page, to every visitor. It is a setting, not a navigation item:
it stands after the navigation items (in the phone menu on its own row at the bottom), and takes no part in the
items' hover sway or staggered entry. It is an icon-only button at every width, 40 px square, with no text and no
monitor icon. Its accessible name is «Тёмная тема» and it is pressed (`aria-pressed`) while the dark theme is in
effect. Its icon shows the theme a press would switch to: a moon while the light theme is in effect, a sun while the
dark one is. Until the reader presses it, the theme SHALL follow the device setting, a change of it included. A press
SHALL switch to the opposite of the theme in effect, at once and without a reload, and from then on that choice
holds whatever the device does. There is no way back to following the device. Page surfaces, native form
controls, the logo and a captcha widget shown after the press SHALL all use the theme in effect. Before the page is
interactive the icon already matches the theme in effect, chosen by CSS from the stored choice, else from the device.

#### Scenario: Press on a light device
- **GIVEN** a light device and no stored choice
- **WHEN** the visitor presses the toggle
- **THEN** the page, its form controls and the logo are dark without a reload, the icon is a sun and the button is pressed

#### Scenario: Press again
- **GIVEN** a light device and the dark theme chosen by a press
- **WHEN** the visitor presses the toggle again
- **THEN** the page is light, the icon is a moon, and turning the device dark does not turn the page dark

#### Scenario: Device change before any press
- **GIVEN** a light device and no stored choice
- **WHEN** the device turns dark
- **THEN** the page, the icon and the pressed state turn dark with no reload

#### Scenario: Keyboard and name
- **GIVEN** a keyboard user
- **WHEN** they reach the toggle and press Enter or Space
- **THEN** it has the name «Тёмная тема», tells whether the dark theme is in effect, and switches the theme (NFR-5)

#### Scenario: Captcha follows the press
- **GIVEN** a light device and the dark theme chosen by a press
- **WHEN** a captcha widget is shown
- **THEN** it is dark

#### Scenario: Narrowest wide row
- **GIVEN** an admin at a 640 px viewport
- **WHEN** any page renders
- **THEN** the navigation items and the toggle stand on one row without sideways scroll

#### Scenario: Phone width
- **GIVEN** a 320 px viewport
- **WHEN** the header menu is opened
- **THEN** the toggle is usable and the page does not scroll sideways

### Requirement: Remembered choice (FR-9)
A press SHALL store the chosen theme (`light` or `dark`) in the browser, and it SHALL apply on later visits before the
first paint, with no flash of the other theme. No cookie SHALL be written for it. Nothing is stored before the first
press. An unreadable or unknown stored value SHALL count as no choice, so the theme follows the device. When the
browser refuses storage, the choice SHALL still apply until the page is reloaded.

#### Scenario: Reload without a flash
- **GIVEN** a stored `dark` choice on a light device
- **WHEN** the visitor reloads any page
- **THEN** the first painted frame is dark, with the sun icon

#### Scenario: Junk value
- **GIVEN** the stored value is `abc`
- **WHEN** a page is opened
- **THEN** the theme follows the device and no error shows

#### Scenario: Storage refused
- **GIVEN** a browser that refuses storage
- **WHEN** the visitor presses the toggle
- **THEN** the page switches theme and nothing fails

#### Scenario: Static pages stay static
- **GIVEN** no environment variables are set
- **WHEN** `npm run build` runs
- **THEN** it succeeds and `/`, `/privacy` and `/about` are not marked `ƒ` (NFR-3)

### Requirement: Both themes keep contrast (NFR-4)
Both themes, however reached, SHALL use the same tokens and meet the contrast thresholds of visual-identity NFR-2.

#### Scenario: Contrast check
- **GIVEN** the colour tokens of both themes
- **WHEN** the token contrast test runs
- **THEN** every listed pair meets its threshold in both themes

