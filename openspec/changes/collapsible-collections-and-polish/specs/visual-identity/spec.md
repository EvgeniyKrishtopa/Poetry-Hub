# Spec Delta

## MODIFIED Requirements

### Requirement: Two type roles (FR-4)
Level-1 and level-2 headings, dialog titles, the home banner title, and poem titles, collection titles and author
names (as page headings and as links) SHALL use the display face, Prata, except that breadcrumbs and admin screens
show titles and names in the text face, and that collection titles in the two lists of collections (the public author page
and `/account/poems`) are set in Noto Sans, bold, so a collection stands out from the poems under it
(collapsible-collections-and-polish FR-5; Prata has no bold weight). The small author name under a poem title (home cards and latest
publications) also keeps the text face and its muted colour; in a card only the title turns red. All other text,
including buttons and form fields, SHALL use Noto Sans with a `sans-serif` fallback. Both faces SHALL cover Cyrillic.

#### Scenario: Roles on a poem page
- **GIVEN** a published poem
- **WHEN** its page renders
- **THEN** the poem's title uses the display face and the stanzas use Noto Sans

#### Scenario: Roles in a list of collections
- **GIVEN** a public author with a collection holding a poem
- **WHEN** a visitor opens the author page and opens the collection
- **THEN** the collection's title is bold Noto Sans and the poem's title uses the display face
- **AND** on the collection's own page its title, the level-1 heading, uses the display face

#### Scenario: Roles on the home page
- **GIVEN** the home page with its sections
- **WHEN** a visitor opens `/`
- **THEN** the banner title and section headings use the display face
