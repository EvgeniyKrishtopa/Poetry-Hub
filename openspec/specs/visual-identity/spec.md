# visual-identity Specification

## Purpose
TBD - created by archiving change vintage-design-upgrade. Update Purpose after archive.
## Requirements
### Requirement: Header logo (FR-1)
The header SHALL show a logo as one link to `/` with the accessible name «Поэтический Хаб»: one SVG image of a mark (a
notebook and a pen inside a copper ring) followed by the name «Поэтический Хаб» drawn as outlines in the display face,
in a light-theme file and a dark-theme file, the one for the theme in effect shown (the
reader's choice, else the device setting: FR-10 of ui-polish-and-theme-switcher). The link's name comes from
the image's alternative text. The header's height SHALL be about 65 px at 320 px growing to 73 px from 896 px, set by its 40 px menu button and
navigation controls plus the header padding; the logo (32 px high at 320 px, growing to 40 px from 896 px) is no taller
than they are (decided 2026-12-09). The header
SHALL keep its one row at 320 px without sideways scroll, the logo SHALL grow with the viewport (site-header FR-1), and
the mark SHALL start on the page column's edge.

#### Scenario: Logo links home
- **GIVEN** a visitor on any page
- **WHEN** they follow the header logo
- **THEN** the home page opens, and the link's accessible name is «Поэтический Хаб»

#### Scenario: Smallest phone
- **GIVEN** a 320 px viewport
- **WHEN** any page renders
- **THEN** the logo and the menu button stand on one row and the page does not scroll sideways

#### Scenario: Logo follows the chosen theme
- **GIVEN** a light device and the dark theme chosen by the toggle
- **WHEN** any page renders
- **THEN** the dark-theme logo is shown

### Requirement: Tab icon (FR-2)
The site SHALL declare a tab icon showing the logo mark without the name on a filled disc inside the ring, as SVG with an
`.ico` fallback. The SVG SHALL have two colour sets (FR-13 of ui-polish-and-theme-switcher): the light one (warm-white
disc, as before) when the device setting is light; when it is dark, the ring, notebook, lines and pen take the colours
of the dark logo (`public/logo-dark.svg`) on a `#131211` disc (the dark theme's page background). It SHALL
follow the device setting only, never the header's theme choice. A browser that cannot do this (the `.ico` fallback
included) shows the light icon. Page titles SHALL keep their current form.

#### Scenario: Tab of an inner page
- **GIVEN** a browser that shows tab icons
- **WHEN** a visitor opens `/authors`
- **THEN** the tab shows the logo mark and a title ending in «| Поэтический Хаб»

#### Scenario: Dark device
- **GIVEN** a dark device and a browser that applies the device setting to SVG icons
- **WHEN** any page is opened, even after the toggle chose the light theme
- **THEN** the tab icon has the dark colour set

#### Scenario: Light device
- **GIVEN** a light device and the dark theme chosen by the toggle
- **WHEN** any page is opened
- **THEN** the tab icon has the light colour set

### Requirement: Graphite and copper palette (FR-3)
Both themes SHALL use the palette of the approved mockup: graphite, warm white and copper. No control, link, focus ring or page
surface SHALL be purple or blue: no colour token with more than 20% saturation has a hue between 190° and 320°. The
Google mark is exempt.

#### Scenario: No purple left
- **GIVEN** the light or the dark theme
- **WHEN** any page renders
- **THEN** no control, link or focus ring is purple or blue

### Requirement: Two type roles (FR-4)
Level-1 and level-2 headings, dialog titles, the home banner title, and poem titles, collection titles and author
names (as page headings and as links) SHALL use the display face, Prata, except that breadcrumbs and admin screens
show titles and names in the text face. The small author name under a poem title (home cards and latest
publications) also keeps the text face and its muted colour; in a card only the title turns red. All other text,
including buttons and form fields, SHALL use Noto Sans with a `sans-serif` fallback. Both faces SHALL cover Cyrillic.

#### Scenario: Roles on a poem page
- **GIVEN** a published poem
- **WHEN** its page renders
- **THEN** the poem's title uses the display face and the stanzas use Noto Sans

#### Scenario: Roles on the home page
- **GIVEN** the home page with its sections
- **WHEN** a visitor opens `/`
- **THEN** the banner title and section headings use the display face

### Requirement: Tokens are the only source (NFR-1)
Colours and font families SHALL be defined as tokens in `src/app/globals.css`; component styles SHALL hold no raw
colour value or family name. Allowed: `transparent`, `currentColor`, `black` or `white` as the second part of a
`color-mix`, and generic families such as `monospace`. Static image files are exempt.

#### Scenario: Style check
- **GIVEN** the component stylesheets and class lists
- **WHEN** the component styles are checked
- **THEN** they hold no raw colour value and no font family name

### Requirement: Contrast (NFR-2)
In both themes, text SHALL reach 4.5:1 against its background, including on buttons, on hover and on the red title
hover; non-text indicators SHALL reach 3:1. Only text that is large by WCAG at every
viewport width (at least 24 px, or 18.66 px bold) MAY use 3:1; a heading that shrinks below that needs 4.5:1.

#### Scenario: Contrast check
- **GIVEN** the colour tokens of both themes
- **WHEN** the token contrast test runs
- **THEN** every listed pair meets its threshold in both themes

### Requirement: Self-hosted assets (NFR-5)
Fonts, logo, icon and cursor SHALL be served from the site itself, with no request to a third party from the
browser, and SHALL add no runtime dependency. Images SHALL not depend on a font: the name in the logo is outlined shapes, and no image holds live text.

#### Scenario: Network
- **GIVEN** a browser with an empty cache
- **WHEN** a page loads
- **THEN** no font or image of this change is requested from another host

