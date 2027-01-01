# Spec Delta

## ADDED Requirements

### Requirement: The epigraph and the separator keep to the poem's width (collapsible-collections-and-polish FR-1)
A poem's text block SHALL be as wide as its widest line, the epigraph included, and SHALL NOT be wider than the page's column. Inside the block the epigraph SHALL be right-aligned with its right edge at the block's right edge, and the «* * *» separator SHALL be centred in the block. The block SHALL start at the column's left edge. The rule SHALL hold on the public poem page, on the author's own poem page, and in the editor's «Просмотр».

#### Scenario: Short lines in a wide column
- **GIVEN** a poem whose lines are much shorter than the column, with an epigraph shorter than its widest line and a «* * *» line
- **WHEN** its page renders at 1440 px
- **THEN** the epigraph ends at the right edge of the poem's widest line, and the middle of «* * *» is the middle of that line

#### Scenario: Preview
- **GIVEN** the same text in the add form
- **WHEN** the author opens «Просмотр»
- **THEN** the epigraph and «* * *» stand in the same places relative to the poem's lines

#### Scenario: The epigraph is the widest line
- **GIVEN** a poem whose epigraph is wider than every line of its stanzas
- **WHEN** its page renders
- **THEN** the epigraph starts at the column's left edge, and «* * *» is centred under it

#### Scenario: A line longer than the column
- **GIVEN** a poem with a line longer than the column
- **WHEN** its page renders at 320 px
- **THEN** the block is as wide as the column, the line wraps, and the page does not scroll sideways

### Requirement: The author's total on the author page (collapsible-collections-and-polish FR-3)
On `/authors/<id>` for a public author with at least one poem, below the profile and above the «Сборники произведений» and «Произведения» sections, the page SHALL show the line «Всего произведений: <n>», where n is the number of all the author's poems, those in collections and the free ones together. The line SHALL NOT be shown when the author has no poems or when the poems can't be read. It SHALL be the same for every visitor.

#### Scenario: Collected and free poems
- **GIVEN** a public author with 9 poems in collections and 3 free poems
- **WHEN** a guest opens `/authors/<id>`
- **THEN** «Всего произведений: 12» is shown once, above «Сборники произведений»

#### Scenario: No poems
- **GIVEN** a public author with no poems
- **WHEN** a guest opens `/authors/<id>`
- **THEN** no «Всего произведений» line exists

#### Scenario: Poems unavailable
- **GIVEN** a public author whose poems can't be read
- **WHEN** a guest opens `/authors/<id>`
- **THEN** no «Всего произведений» line exists, and «Произведения сейчас недоступны.» is shown

#### Scenario: Collections unavailable
- **GIVEN** a public author with 12 poems whose collections can't be read
- **WHEN** a guest opens `/authors/<id>`
- **THEN** «Всего произведений: 12» is shown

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
- **THEN** the epigraph block sits at the right edge of the poem's text block (collapsible-collections-and-polish FR-1) and each of its lines is right-aligned (a ragged left edge), smaller, muted, and italic above the first stanza; a «* * *» separator (a `separator` role), centred in the poem's text block, stands between the stanzas; and the indented line is shifted right while the others start at the left edge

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

### Requirement: Poem list on the author page (FR-1)
On `/authors/<id>` for a public author, below the profile (after the about section, or after the photo when there is no about), after the line with the author's total when that line is shown (collapsible-collections-and-polish FR-3), and after the collections section «Сборники произведений» when that section is shown (public-collections FR-2), the page SHALL show a section with the level-2 heading «Произведения» followed by exactly one of: a list with one item per free poem of that author — a poem in no collection — in the author's order (drag-and-drop-ordering FR-4), each item showing only the poem's title as a link to `/authors/<id>/poems/<poemId>` (public-collections FR-3); or, when the author has no poems at all, the text «У автора пока ещё нет публикаций.» and no list (refine-author-page-and-contact FR-5); or, when the poems can't be read, the text «Произведения сейчас недоступны.» and no list, while the rest of the page still renders (add-poem-creation FR-11). When the author has poems and every one of them is in a collection, the «Произведения» section SHALL NOT be rendered (public-collections FR-3). A poem in a collection SHALL NOT appear in this section. The section SHALL keep the former list page's look (title links in the regular text colour and the same spacing; red on hover and focus, interaction-styling FR-5). It SHALL be the same for every visitor: signed out, signed in as another reader, or signed in as the owner. The page SHALL show no link to `/authors/<id>/poems`.

#### Scenario: Author with poems
- **GIVEN** a public author whose poems are «Осенний сад» (published 2026-03-12) and «Ночной вокзал» (published 2026-07-01), both in no collection
- **WHEN** an anonymous visitor opens `/authors/<id>`
- **THEN** after the about section and the line «Всего произведений: 2», a level-2 heading «Произведения» is followed by a list of two links, in order, «Ночной вокзал» then «Осенний сад», each with `href="/authors/<id>/poems/<that poem's id>"`
- **AND** no poem text, date, genre, or illustration is shown, and no link «Произведения автора» exists

#### Scenario: Free poems only
- **GIVEN** a public author with the free poem «Первый снег» and the poem «Ночной вокзал» in the collection «Осенний цикл»
- **WHEN** a visitor opens `/authors/<id>`
- **THEN** the «Произведения» list holds only «Первый снег»
- **AND** the «Сборники произведений» section comes before the «Произведения» section

#### Scenario: Every poem in a collection
- **GIVEN** a public author whose every poem is in a collection
- **WHEN** a visitor opens `/authors/<id>`
- **THEN** no «Произведения» heading, list, or empty text is rendered, and the «Сборники произведений» section is shown

#### Scenario: Author without poems
- **GIVEN** a public author with no poems
- **WHEN** a visitor opens `/authors/<id>`
- **THEN** the level-2 heading «Произведения» and the text «У автора пока ещё нет публикаций.» are shown below the profile
- **AND** the poems section holds no list, and no «Сборники произведений» section is rendered, whatever empty collections the author has

#### Scenario: Poems unavailable
- **GIVEN** a public author whose profile reads fine and whose poems can't be read
- **WHEN** a visitor opens `/authors/<id>`
- **THEN** the profile is shown, the «Произведения» section shows «Произведения сейчас недоступны.» and no list, and no «Сборники произведений» section is rendered

#### Scenario: Placement without about
- **GIVEN** a public author with free poems, no collection, and no about
- **WHEN** their page renders
- **THEN** the line with the author's total comes right after the photo or its placeholder, and the poems section right after that line

#### Scenario: Following a title
- **GIVEN** a visitor on `/authors/<id>` of an author with free poems
- **WHEN** they activate a poem title
- **THEN** that poem's page opens

#### Scenario: Same entry for the owner and other readers
- **GIVEN** a public author with poems, a signed-in reader who owns that profile, and a signed-in reader who doesn't
- **WHEN** each opens `/authors/<id>`
- **THEN** both see the same headings and the same links in the same order

### Requirement: Safe Markdown in poems (add-poem-creation NFR-5)
A poem's rendered text SHALL contain no raw HTML from the source. Only paragraphs, strong, emphasis, blockquotes (shown as an epigraph), thematic breaks (shown as «* * *» centred in the poem's text block), and line breaks SHALL be rendered as elements; headings and lists typed by hand SHALL be rendered as their plain text, and so SHALL links and images (the rule of author-profiles NFR-1, narrowed for poems).

#### Scenario: Script tag
- **GIVEN** a poem text containing `<script>alert(1)</script>`
- **WHEN** its page renders
- **THEN** the output contains no `script` element

#### Scenario: Heading and list typed by hand
- **GIVEN** a poem text "## Часть\n\n- строка"
- **WHEN** its page renders
- **THEN** no heading or list element is rendered, and the words "Часть" and "строка" are shown

#### Scenario: Link becomes text
- **GIVEN** a poem text `[site](https://evil.example)`
- **WHEN** its page renders
- **THEN** the text "site" is shown and the poem holds no `a` element
