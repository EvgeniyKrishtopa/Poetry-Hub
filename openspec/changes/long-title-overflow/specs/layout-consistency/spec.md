# Spec Delta

## MODIFIED Requirements

### Requirement: Long words wrap (pre-deploy-bug-fixes FR-3)

No page SHALL scroll horizontally because an author's text holds a long word without spaces: a poem title or
text, a collection title or description, or an author's name or «about» text breaks onto the next line instead, in headings, cards, lists, the breadcrumb trail,
notices and dialogs. Where a line cap applies, the wrapped text ends with «…» at the cap. A button's label still SHALL NOT wrap.

#### Scenario: Long poem title on a phone
- **GIVEN** a poem whose title is one 60-letter word
- **WHEN** its public page and its owner's page are opened at 320 px and at 390 px
- **THEN** the title wraps and the page does not scroll sideways

#### Scenario: Long author name and collection title
- **GIVEN** an author whose first and last names are 60 letters each without spaces, and their collection whose
  title is one 60-letter word
- **WHEN** the author, collection, poem and home pages that show them are opened at 320 px and at 390 px
- **THEN** none scrolls sideways

#### Scenario: Ordinary text is unchanged
- **GIVEN** titles and names made of ordinary words
- **WHEN** any page is opened at 320 px and at 896 px
- **THEN** no word that fits its line whole is broken (a word wider than its line may be), and buttons keep
  their labels on one line

## ADDED Requirements

### Requirement: Home titles and names take two lines (long-title-overflow FR-4)
On `/` a poem title and an author name SHALL take at most 2 lines, ending with «…» when longer: in the featured
poem cards, the author cards and the latest publications list.

#### Scenario: Long title in a featured card
- **GIVEN** a featured poem whose title needs 3 lines in its card
- **WHEN** `/` is opened at 320 px and at 896 px
- **THEN** the title takes 2 lines ending with «…», and the card's link name still holds the whole title

#### Scenario: Long name on an author card
- **GIVEN** an author whose name needs 3 lines in the card
- **WHEN** `/` is opened at 320 px
- **THEN** the name takes 2 lines ending with «…»

#### Scenario: Latest publications
- **GIVEN** a latest poem with a long title and a long author name
- **WHEN** `/` is opened at 320 px
- **THEN** each takes at most 2 lines, and hovering or focusing the title still shifts it and shows its focus ring

#### Scenario: Short title
- **GIVEN** a title that fits one line
- **WHEN** `/` is opened
- **THEN** it is shown whole, without «…»

### Requirement: Title lists take two lines (long-title-overflow FR-5)
In the lists of the author page (poems, collections and their poems), both collection pages (the public one and the owner's), the owner's poem and
collection board and the collection poems selection, each title SHALL take at most 2 lines, ending with «…» when
longer. The drag handle and the checkbox SHALL keep their size.

#### Scenario: Long title on the author page
- **GIVEN** a poem and a collection whose titles need 3 lines at 320 px
- **WHEN** the author page is opened
- **THEN** each takes 2 lines ending with «…»

#### Scenario: Both collection pages
- **GIVEN** a collection holding a poem whose title needs 3 lines at 320 px
- **WHEN** its public page and its owner's page are opened
- **THEN** on each the poem title takes 2 lines ending with «…»

#### Scenario: Owner's board and selection
- **GIVEN** the same titles
- **WHEN** `/account/poems` and the collection poems selection are opened at 320 px
- **THEN** each title takes at most 2 lines, the handle and checkbox are not squeezed, and nothing scrolls sideways

### Requirement: Breadcrumb labels take one line (long-title-overflow FR-6)
Each label of the breadcrumb trail SHALL take at most 1 line, ending with «…» when longer. The trail itself may
still wrap between labels. Pointing at a label SHALL show its whole text.

#### Scenario: Long current title on a phone
- **GIVEN** a poem with a 60-character title of ordinary words
- **WHEN** its page is opened at 320 px
- **THEN** the title's crumb takes one line ending with «…» and nothing scrolls sideways

#### Scenario: Pointing at a cut label
- **GIVEN** a crumb cut with «…»
- **WHEN** the pointer rests on it
- **THEN** its whole text is shown

#### Scenario: Long parent label
- **GIVEN** an author with a very long name
- **WHEN** their poem page is opened at 320 px
- **THEN** the author's crumb takes one line ending with «…» and still leads to the author

### Requirement: Headings are balanced and whole (long-title-overflow FR-7)
The large heading that names a poem, a collection or an author (the poem's public and owner's pages, both collection
pages, the author page) SHALL show the whole text, never cut, with lines of balanced length where the browser
supports it.

#### Scenario: Two-line poem heading
- **GIVEN** a title that needs two lines
- **WHEN** the poem page is opened
- **THEN** the whole title is shown and the lines are of similar length

#### Scenario: Collection and author headings
- **GIVEN** a long collection title and a long author name
- **WHEN** both collection pages and the author page are opened at 320 px
- **THEN** each heading is shown whole in balanced lines and nothing scrolls sideways

### Requirement: Cut text stays readable to assistive technology (long-title-overflow NFR-1)
A line cap SHALL be visual only: the page SHALL still contain the whole title or name.

#### Scenario: Accessible name
- **GIVEN** a title cut on screen
- **WHEN** the link's accessible name is read
- **THEN** it holds the whole title
