# Spec Delta

## MODIFIED Requirements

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
