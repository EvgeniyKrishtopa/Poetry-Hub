# Spec Delta

## Purpose

Lets a reader choose the site's colour theme, or leave it to the device, and keeps that choice in their browser.

## ADDED Requirements

### Requirement: Theme choice (FR-8)
The header SHALL offer a theme control on every page, to every visitor. It is a setting, not a navigation item:
it stands after the navigation items (in the phone menu on its own row at the bottom), and takes no part in the
items' hover sway or staggered entry. It has no visible label; its accessible name is «Тема оформления». In the header
row from 640 to 1023 px it shows only an icon and an arrow; from 1024 px and in the phone menu the current choice is
visible. Until the
page is interactive it may show «Как на устройстве», while the page colours already follow the stored choice. It has the choices «Как на устройстве» (the
default), «Светлая» and «Тёмная». Choosing one SHALL change the theme at once, without a reload. With «Как на
устройстве» the theme SHALL follow the device setting, a change of it included. Page surfaces, native form controls,
the logo and a captcha widget shown after the choice SHALL all use the chosen theme.

#### Scenario: Choose dark on a light device
- **GIVEN** a light device and no stored choice
- **WHEN** the visitor chooses «Тёмная»
- **THEN** the page, its form controls and the logo are dark without a reload

#### Scenario: Back to the device
- **GIVEN** a stored «Тёмная» choice on a light device
- **WHEN** the visitor chooses «Как на устройстве»
- **THEN** the page is light, and turning the device dark turns the page dark

#### Scenario: Keyboard and name
- **GIVEN** a keyboard user
- **WHEN** they reach the theme control and operate it
- **THEN** it has the name «Тема оформления», tells which choice is current, and each choice can be selected (NFR-5)

#### Scenario: Captcha follows the choice
- **GIVEN** a light device and a «Тёмная» choice
- **WHEN** a captcha widget is shown
- **THEN** it is dark

#### Scenario: Narrowest wide row
- **GIVEN** an admin at a 640 px viewport
- **WHEN** any page renders
- **THEN** the navigation items and the theme control stand on one row without sideways scroll

#### Scenario: Compact in a narrow row
- **GIVEN** a 640 px viewport
- **WHEN** any page renders
- **THEN** the control shows no choice text, and its list still offers the three choices

#### Scenario: Phone width
- **GIVEN** a 320 px viewport
- **WHEN** the header menu is opened
- **THEN** the theme control is usable and the page does not scroll sideways

### Requirement: Remembered choice (FR-9)
The choice SHALL be kept in the browser and SHALL apply on later visits before the first paint, with no flash of the
other theme. No cookie SHALL be written for it. An unreadable or unknown stored value SHALL count as «Как на
устройстве». When the browser refuses storage, the choice SHALL still apply until the page is reloaded.

#### Scenario: Reload without a flash
- **GIVEN** a stored «Тёмная» choice on a light device
- **WHEN** the visitor reloads any page
- **THEN** the first painted frame is dark

#### Scenario: Junk value
- **GIVEN** the stored value is `abc`
- **WHEN** a page is opened
- **THEN** the theme follows the device and no error shows

#### Scenario: Storage refused
- **GIVEN** a browser that refuses storage
- **WHEN** the visitor chooses «Тёмная»
- **THEN** the page turns dark and nothing fails

#### Scenario: Static pages stay static
- **GIVEN** no environment variables are set
- **WHEN** `npm run build` runs
- **THEN** it succeeds and `/`, `/privacy` and `/about` are not marked `ƒ` (NFR-3)

### Requirement: Both themes keep contrast (NFR-4)
Both themes, however chosen, SHALL use the same tokens and meet the contrast thresholds of visual-identity NFR-2.

#### Scenario: Contrast check
- **GIVEN** the colour tokens of both themes
- **WHEN** the token contrast test runs
- **THEN** every listed pair meets its threshold in both themes
