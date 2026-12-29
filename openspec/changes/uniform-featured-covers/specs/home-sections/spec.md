# Spec Delta

## MODIFIED Requirements

### Requirement: Featured poems (FR-2)
The page SHALL show a section of the poems the admin chose, at most 4, in the admin's order. Each card SHALL show a cover, the poem's title and its author's name, and SHALL link to the poem's page. Every cover SHALL be a 3:2 box as wide as the card, so all covers have the same height at a given viewport width. The poem's illustration SHALL fill the box without distortion and with no empty band: one taller than 3:2 keeps its top and loses its bottom, one wider than 3:2 loses both sides equally (FR-1 of uniform-featured-covers). A poem without an illustration SHALL show the one placeholder picture shipped with the site, the same in both themes (FR-2 of uniform-featured-covers). The section SHALL be left out when no poem is chosen. It SHALL NOT contain a «Все произведения» link.

#### Scenario: Four chosen poems
- **GIVEN** the admin chose 4 poems, one of them without an illustration
- **WHEN** a visitor opens `/`
- **THEN** 4 cards are shown in the chosen order, each with title and author name and a link to its poem page
- **AND** the poem without an illustration shows the placeholder picture, as tall as the other covers

#### Scenario: Nothing chosen
- **GIVEN** no poem is chosen
- **WHEN** a visitor opens `/`
- **THEN** the featured section and its heading are absent

#### Scenario: Fewer than four chosen
- **GIVEN** the admin chose 2 poems
- **WHEN** a visitor opens `/`
- **THEN** exactly 2 cards are shown and no empty slot

#### Scenario: Tall illustration
- **GIVEN** a chosen poem with a portrait illustration next to one with a landscape illustration
- **WHEN** a visitor opens `/` at 320 px or at 896 px
- **THEN** both covers have the same height, the top of the portrait illustration is visible across its full width, only its bottom is cut, and the cards of one row still end at the same bottom edge

#### Scenario: Wide illustration
- **GIVEN** a chosen poem with an illustration wider than 3:2
- **WHEN** a visitor opens `/`
- **THEN** the illustration's full height is visible and both its sides are cut equally

#### Scenario: Placeholder picture
- **GIVEN** two chosen poems without an illustration
- **WHEN** a visitor opens `/` in the light or in the dark theme
- **THEN** both cards show the same placeholder picture with an empty `alt`, and each link is still named with the title and the author

#### Scenario: Placeholder file
- **GIVEN** the placeholder picture shipped with the site
- **WHEN** the file is checked
- **THEN** it is a 3:2 JPEG at least 1200 px wide and at most 400 KB
