## ADDED Requirements

### Requirement: Poem text is upright (responsive-header-and-layout-polish FR-7)

A poem's text SHALL be set upright, on its page and in the editor's «Просмотр». Text the author marked as
emphasis SHALL be italic. The epigraph keeps its italic setting, and emphasis inside it is upright.

#### Scenario: Plain stanzas
- **GIVEN** a poem without emphasis
- **WHEN** its page renders
- **THEN** its stanzas are not italic

#### Scenario: Emphasis
- **GIVEN** a poem text "тихий *вечер*"
- **WHEN** its page renders
- **THEN** «вечер» is italic and «тихий» is not

#### Scenario: Preview
- **GIVEN** the add form with the text "тихий *вечер*"
- **WHEN** the author opens «Просмотр»
- **THEN** «вечер» is italic and «тихий» is not

#### Scenario: Emphasis in the epigraph
- **GIVEN** a poem text that starts with "> тихий *вечер*"
- **WHEN** its page renders
- **THEN** «тихий» is italic and «вечер» is upright
