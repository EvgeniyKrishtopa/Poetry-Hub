# Spec Delta

## MODIFIED Requirements

### Requirement: Poem page (FR-4)
`/authors/<id>/poems/<poemId>` SHALL show, in order: the poem's illustration with alt text «Иллюстрация: <title>» when the poem has one (nothing in its place otherwise, so the page starts with the title) shown whole in its own proportions (FR-7 of ui-polish-and-theme-switcher): as wide as the column, and when that would make it taller than 80% of the viewport, 80% of the viewport high and narrower to match, its left edge on the same line as the title and the text, so no empty band stands beside it, never cropped or stretched, the title as the level-1 heading, on the public page a line naming the author that links to `/authors/<id>`, the poem's text, and a footer with the publication date and, when the poem has a genre that Contentful still lists, the line «Жанр: <genre name>». The text SHALL be rendered as safe Markdown (add-poem-creation NFR-5) with every line break inside a paragraph kept (add-poem-creation FR-10). The date SHALL be shown in Russian long form inside a `<time>` element whose `datetime` attribute is the ISO date.

#### Scenario: Full poem
- **GIVEN** a poem «Осенний сад» of author `<id>` with an illustration, genre «Лирика», published 2026-03-12, whose text has two stanzas of four lines separated by a blank line
- **WHEN** a visitor opens `/authors/<id>/poems/<poemId>`
- **THEN** an image with alt «Иллюстрация: Осенний сад» comes first, then the level-1 heading «Осенний сад», then the author's name as a link to `/authors/<id>`, then two paragraphs, each showing its four lines on separate lines
- **AND** the footer after the text shows a `<time datetime="2026-03-12">` reading «12 марта 2026 г.» and the text «Жанр: Лирика»

#### Scenario: No illustration
- **GIVEN** a poem without an illustration
- **WHEN** its page renders
- **THEN** the level-1 heading is the first element of the poem, and the poem holds no image

#### Scenario: No genre
- **GIVEN** a poem saved with «Без жанра», or whose genre tag no longer exists in Contentful
- **WHEN** its page renders
- **THEN** the footer shows the date and no «Жанр:» line

#### Scenario: Genre renamed
- **GIVEN** a poem with the genre tag «Лирика», renamed in Contentful to «Лирическое»
- **WHEN** its page renders after the Contentful cache refreshes
- **THEN** the footer reads «Жанр: Лирическое»

#### Scenario: Epigraph, separator, and indent
- **GIVEN** a poem text that starts with "> Эпиграф", has a "* * *" line between two stanzas, and a line starting with an indent step (two em spaces)
- **WHEN** its page renders
- **THEN** the epigraph block sits at the right edge and each of its lines is right-aligned (a ragged left edge), smaller, muted, and italic above the first stanza; a centred «* * *» separator (a `separator` role) stands between the stanzas; and the indented line is shifted right while the others start at the left edge

#### Scenario: Markdown is rendered
- **GIVEN** a poem whose text is "**Bold** line\nsecond line"
- **WHEN** its page renders
- **THEN** "Bold" is in a bold element, and "second line" is on its own line in the same paragraph

#### Scenario: Markup is not interpreted
- **GIVEN** a poem whose text is "<b>tag</b> plain"
- **WHEN** its page renders
- **THEN** no `b` element is rendered, and "plain" is shown

#### Scenario: Date does not depend on the server's time zone
- **GIVEN** a poem published 2026-01-01 and a server whose time zone is behind UTC
- **WHEN** its page renders
- **THEN** the date reads «1 января 2026 г.»

#### Scenario: Portrait illustration
- **GIVEN** a poem with a 2:3 illustration
- **WHEN** its page renders
- **THEN** the whole picture is visible, no taller than 80% of the viewport, with its proportions kept

## ADDED Requirements

### Requirement: The illustration's space is held before it loads (web-vitals-and-search-visibility FR-3)
When the poem's illustration has a stored width and height, the poem page and the author's own poem page SHALL reserve, before the file arrives, the same box the loaded picture takes, so the title and the text do not move. An illustration stored without them SHALL be shown as before.

#### Scenario: Portrait picture does not move the text
- **GIVEN** a poem with a 1024 × 1536 illustration uploaded after this change
- **WHEN** its page loads on a 412 px wide screen with a slow image
- **THEN** the title stays where it was before the picture arrived, and the page's layout shift is 0.1 or less

#### Scenario: Replaced illustration
- **GIVEN** a poem with a landscape illustration
- **WHEN** its author replaces it with a portrait one
- **THEN** the stored width and height are those of the new file

#### Scenario: Older illustration
- **GIVEN** a poem whose illustration has no stored size
- **WHEN** its page renders
- **THEN** the picture is shown whole in its own proportions once it loads

### Requirement: The migration does not break the running app (web-vitals-and-search-visibility NFR-3)
After the database migration and before the app is released, the running app SHALL create, edit and show poems as before.

#### Scenario: Old app, new database
- **GIVEN** the migration is applied
- **WHEN** an author creates and then edits a poem through calls that send no width or height
- **THEN** both calls succeed, and the poem's stored width and height are null
