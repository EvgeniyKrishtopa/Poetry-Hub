# Spec Delta

## MODIFIED Requirements

### Requirement: Hero (FR-1)
The home page SHALL open with a hero: a background image that spans the full width of the viewport, edge to edge (wider than the page's text column, as the owner's brief says «на всю ширину экрана»), a title as the page's only `h1`, a text beneath it, and two links styled as buttons: «Читать произведения» to `/authors` and a second one that depends on the visitor (FR-1 of ui-polish-and-theme-switcher): a guest gets «Стать участником» to `/login`; a signed-in reader without a public author profile gets «Стать автором» to `/account/author`; a public author gets «Добавить стихи» to `/account/poems/new`. All three use the button style over the photo and are as wide as their label, inside a place of one width, so «Читать произведения» does not move between them. When the profile cannot be read, a signed-in reader gets «Стать автором»; when the session cannot be checked, the second button is absent. The title, text and image come from the Contentful Home banner (`home-banner` FR-B4); when it cannot be loaded, the hero SHALL show the site name as the `h1`, the static site description and the photo shipped with the site, and the buttons SHALL still work (`home-banner` FR-B5). The centred layout and the 50% overlay are owned by `home-banner` (FR-B6, FR-B7).

#### Scenario: Hero with the CMS greeting
- **GIVEN** the Home banner loads with title "Welcome", a description and an image
- **WHEN** a visitor opens `/`
- **THEN** the page's only `h1` reads "Welcome" and the description is shown beneath it, over the banner's image
- **AND** a link «Читать произведения» leads to `/authors`

#### Scenario: Hero when the CMS is unavailable
- **GIVEN** the Home banner fails with any failure kind
- **WHEN** a visitor opens `/`
- **THEN** the `h1` reads "Поэтический Хаб", the static description and the shipped photo are shown, and the buttons are present

#### Scenario: Guest button
- **GIVEN** a visitor who is not signed in
- **WHEN** they open `/`
- **THEN** the second hero button reads «Стать участником» and leads to `/login`

#### Scenario: Signed in without a public profile
- **GIVEN** a signed-in reader with no author profile, or one missing a first or last name
- **WHEN** they open `/`
- **THEN** the second hero button reads «Стать автором» and leads to `/account/author`

#### Scenario: Public author
- **GIVEN** a signed-in reader with a public author profile
- **WHEN** they open `/`
- **THEN** the second hero button reads «Добавить стихи» and leads to `/account/poems/new`

#### Scenario: Profile read fails
- **GIVEN** a signed-in reader and a failing profile read
- **WHEN** they open `/`
- **THEN** the second button reads «Стать автором» and the page is not the error screen

#### Scenario: Session unknown
- **GIVEN** the session cannot be checked
- **WHEN** a visitor opens `/`
- **THEN** only «Читать произведения» is shown

### Requirement: Featured poems (FR-2)
The page SHALL show a section of the poems the admin chose, at most 4, in the admin's order. Each card SHALL show a cover: the poem's illustration shown whole in its own proportions, as wide as the card, uncropped and with no empty band around it (FR-7 of ui-polish-and-theme-switcher), else a neutral 16:9 placeholder, the poem's title and its author's name, and SHALL link to the poem's page. The section SHALL be left out when no poem is chosen. It SHALL NOT contain a «Все произведения» link.

#### Scenario: Four chosen poems
- **GIVEN** the admin chose 4 poems, one of them without an illustration
- **WHEN** a visitor opens `/`
- **THEN** 4 cards are shown in the chosen order, each with title and author name and a link to its poem page
- **AND** the poem without an illustration shows the placeholder cover

#### Scenario: Nothing chosen
- **GIVEN** no poem is chosen
- **WHEN** a visitor opens `/`
- **THEN** the featured section and its heading are absent

#### Scenario: Fewer than four chosen
- **GIVEN** the admin chose 2 poems
- **WHEN** a visitor opens `/`
- **THEN** exactly 2 cards are shown and no empty slot

#### Scenario: Tall illustration
- **GIVEN** a chosen poem with a portrait illustration
- **WHEN** a visitor opens `/`
- **THEN** the whole picture is visible as wide as the card, with no empty band beside it, and the cards of one row still end at the same bottom edge

### Requirement: Cached, session-free sections (NFR-1)
The home page's sections SHALL stay cached and prerenderable: nothing inside their cache scope SHALL read cookies, headers or the session, so the cached parts of the hero, featured, about, authors and latest sections are the same for every visitor. The two session-dependent parts, the closing invitation (FR-6) and the second hero button (FR-1), SHALL each be read on the server in its own boundary outside that cache scope, so neither enters the shared cache and a signed-in reader never receives the invitation. The invitation's fallback is empty; the button's holds its room, so nothing moves when it arrives.

#### Scenario: Same cached sections for a signed-in reader
- **GIVEN** a signed-in reader
- **WHEN** they open `/`
- **THEN** the cached content of the five sections is what a guest sees, and no session read happens in their cache scope

## ADDED Requirements

### Requirement: Neighbouring sections differ (ui-polish-and-theme-switcher FR-11)
No two neighbouring home sections SHALL have the same background, in either theme, whichever sections are absent
(featured, authors, latest, closing invitation). The hero's photo counts as its own background.
The first shown section after the hero SHALL be plain, the next tinted, and so on in turn.

#### Scenario: All sections
- **GIVEN** every section has content and the visitor is a guest
- **WHEN** they open `/`
- **THEN** each section's background differs from the one above it

#### Scenario: Authors absent
- **GIVEN** no author is chosen
- **WHEN** a visitor opens `/`
- **THEN** «О проекте» and «Последние публикации» have different backgrounds

#### Scenario: Latest and featured absent
- **GIVEN** there is no poem at all
- **WHEN** a guest opens `/`
- **THEN** each shown section still differs from its neighbour
