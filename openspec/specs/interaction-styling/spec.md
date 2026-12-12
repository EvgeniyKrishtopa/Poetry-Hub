# interaction-styling Specification

## Purpose
TBD - created by archiving change vintage-design-upgrade. Update Purpose after archive.
## Requirements
### Requirement: Red title hover (FR-5)
A link that shows a poem title, a collection title or an author name SHALL turn that text red with a smooth colour transition on hover
and on keyboard focus. This covers the home page's featured poems, latest publications and author cards, the
authors list, the title lists of an author page and of `/account/poems`, collection titles and the poem titles inside
collections (public and own), and the work board. Admin screens and breadcrumbs are excluded.

#### Scenario: Card hover
- **GIVEN** a featured poem card on the home page
- **WHEN** the pointer is over the card
- **THEN** the poem title fades to red, and the author name on the card keeps its muted colour and the text face

#### Scenario: Keyboard
- **GIVEN** a page with title links
- **WHEN** a title link receives keyboard focus
- **THEN** its title is red and the focus ring is visible

### Requirement: Menu item hover (FR-6)
Every header navigation item and footer item SHALL, on hover and keyboard focus, sway once like a pendulum (tilting one way,
then the other, then settling; about 3° and 0.5 s), take the accent colour and look bolder. The hover reaction applies only on
devices that can hover; a tap on a touch screen SHALL trigger none of it. A disabled item SHALL not react. The logo and the menu button are excluded.

#### Scenario: Header item
- **GIVEN** a wide screen with a mouse
- **WHEN** the pointer enters «Наши авторы»
- **THEN** the item sways once, changes colour and looks bolder

#### Scenario: Footer button
- **GIVEN** a device that can hover and an enabled «Настройки cookie»
- **WHEN** the pointer enters «Настройки cookie»
- **THEN** it reacts the same way as the footer links

### Requirement: Pen cursor (FR-7)
On devices with a fine pointer, the cursor over links and enabled buttons and button-like controls SHALL be a
vintage pen whose tip is the click point, with the system pointer as fallback. Disabled controls, text inputs and
drag handles SHALL keep their current cursors.

#### Scenario: Over a link
- **GIVEN** a device with a fine pointer
- **WHEN** the mouse is over a link
- **THEN** the cursor is the pen

#### Scenario: Disabled button
- **GIVEN** a device with a fine pointer and a disabled button
- **WHEN** the mouse is over a disabled button
- **THEN** the cursor is not the pen

#### Scenario: Drag handle
- **GIVEN** a device with a fine pointer on the work board
- **WHEN** the mouse is over a work board handle
- **THEN** the cursor is the grab hand

### Requirement: Soft pill buttons (FR-8)
Buttons and button-looking links drawn by the shared `Button` and `ButtonLink` SHALL be pill-shaped with a smooth
hover change; every enabled one also rises 1 px (not under reduced motion). Per variant: `primary` (graphite fill, inverted in the dark theme) shifts toward copper; `outline`
(copper-tinted border) and `ghost` (borderless) fade in a light tint; `onImage` fades in a light tint over the photo;
`danger` (red text on a light red tint) fills solid red. The footer's text-like buttons are menu items (FR-6), not
covered here; the header's «Выйти» rests in the same
colour as the other navigation items and gets both this and FR-6. `outline` is used for «Редактировать произведение», «Редактировать сборник» and
the Google sign-in button, and nowhere else. They
SHALL keep the existing sizes, one-line label, 40 px minimum height and disabled state.

#### Scenario: Hover
- **GIVEN** a device that can hover
- **WHEN** the pointer is over an enabled primary button
- **THEN** its fill shifts gradually toward copper

#### Scenario: Danger
- **GIVEN** a device that can hover
- **WHEN** the pointer is over an enabled danger button
- **THEN** its light red tint turns into a solid red fill

#### Scenario: Transparent button
- **GIVEN** a device that can hover, on the home page
- **WHEN** the pointer is over the second button on the home banner (home-sections FR-1)
- **THEN** a light tint fades in over the photo

### Requirement: Copper main actions (FR-9)
A `copper` button variant (copper gradient, dark label, a round badge with an arrow at the end; on hover it darkens,
rises 1 px and the arrow turns upward) SHALL be used for these main actions and no others: «Читать произведения» in the home
banner, the home closing invitation, the sign-up submit, and the submits that create a poem or a collection.

#### Scenario: Home banner
- **GIVEN** the home page
- **WHEN** a visitor opens `/`
- **THEN** «Читать произведения» uses the copper variant and the second button («Стать участником», «Стать автором» or «Добавить стихи») uses the `onImage` variant

#### Scenario: Ordinary action
- **GIVEN** a signed-out reader
- **WHEN** the sign-in form renders
- **THEN** its submit uses the primary variant

### Requirement: Reduced motion (NFR-3)
With reduced motion requested, nothing in this change SHALL move or animate position; colour and weight still
change.

#### Scenario: No sway
- **GIVEN** reduced motion is requested
- **WHEN** a menu item is hovered
- **THEN** it changes colour and weight without moving

### Requirement: Hover does not shift layout (NFR-4)
No hover or focus effect SHALL change the size or position of the surrounding elements.

#### Scenario: Neighbours stay
- **GIVEN** the wide header row on a device that can hover
- **WHEN** a header item is hovered
- **THEN** the other items keep their positions

### Requirement: Card and heading accents (FR-10)
Home poem and author cards SHALL show a copper border and rise 3 px on hover and keyboard focus. Left-aligned home section
headings SHALL be followed on the same row by a thin copper rule that fills the remaining width and fades out; where
the heading leaves no room the rule is not seen. The centred closing invitation has no rule. The heading's text does
not change.

#### Scenario: Card accent
- **GIVEN** a device that can hover
- **WHEN** the pointer is over a home card
- **THEN** its border turns copper and the card rises, without moving its neighbours

### Requirement: Latest titles grow and shift (ui-polish-and-theme-switcher FR-2)
A poem title link in the home «Последние публикации» list SHALL, on hover and keyboard focus, grow by 4% and move 6 px
to the right over 0.2 s, keeping its red title hover (FR-5 of interaction-styling). Touch taps SHALL not
trigger it; keyboard focus does on every device, one without hover included; no surrounding element SHALL move (ui-polish-and-theme-switcher NFR-2), and under reduced motion it SHALL not grow or move (ui-polish-and-theme-switcher NFR-1). The page SHALL never scroll sideways: the list
clips what grows past its edge.

#### Scenario: Hover
- **GIVEN** a device that can hover
- **WHEN** the pointer is over a latest title
- **THEN** that title grows and moves right, and the author's name and other rows stay in place

#### Scenario: Keyboard focus
- **GIVEN** a keyboard user
- **WHEN** a latest title receives focus
- **THEN** it reacts the same way

#### Scenario: Pointer resting at the left edge (added by defect fix)
- **GIVEN** a device that can hover
- **WHEN** the pointer rests just inside the left edge of a latest title
- **THEN** the title stays grown and shifted and does not jump back and forth

#### Scenario: Long title on a phone width
- **GIVEN** a 320 px viewport with a mouse and a title that wraps
- **WHEN** it is hovered
- **THEN** the page does not scroll sideways

#### Scenario: Reduced motion
- **GIVEN** reduced motion is requested
- **WHEN** a title is hovered
- **THEN** only its colour changes

### Requirement: Directory names grow and shift (ui-polish-and-theme-switcher FR-3)
An author name link in the `/authors` list SHALL react to hover and keyboard focus exactly as the latest titles do
(ui-polish-and-theme-switcher FR-2), under the same limits.

#### Scenario: Hover a name
- **GIVEN** a device that can hover, on `/authors`
- **WHEN** the pointer is over a name
- **THEN** it grows and moves right while the other names stay in place

