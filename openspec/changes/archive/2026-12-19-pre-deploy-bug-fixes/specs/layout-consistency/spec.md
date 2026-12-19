## ADDED Requirements

### Requirement: Long words wrap (pre-deploy-bug-fixes FR-3)

No page SHALL scroll horizontally because an author's text holds a long word without spaces: a poem title or
text, a collection title or description, or an author's name or «about» text breaks onto the next line instead, in headings, cards, lists, the breadcrumb trail,
notices and dialogs. A button's label still SHALL NOT wrap.

#### Scenario: Long poem title on a phone
- **GIVEN** a poem whose title is one 80-letter word
- **WHEN** its public page and its owner's page are opened at 320 px and at 390 px
- **THEN** the title wraps and the page does not scroll sideways

#### Scenario: Long author name and collection title
- **GIVEN** an author whose first and last names are 60 letters each without spaces, and their collection whose
  title is one 80-letter word
- **WHEN** the author, collection, poem and home pages that show them are opened at 320 px and at 390 px
- **THEN** none scrolls sideways

#### Scenario: Ordinary text is unchanged
- **GIVEN** titles and names made of ordinary words
- **WHEN** any page is opened at 320 px and at 896 px
- **THEN** no word that fits its line whole is broken (a word wider than its line may be), and buttons keep
  their labels on one line
