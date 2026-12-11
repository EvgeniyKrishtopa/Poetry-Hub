# Spec Delta

## ADDED Requirements

### Requirement: The form preview shows the whole picture (ui-polish-and-theme-switcher FR-7)
The illustration preview in the add and edit forms SHALL show the whole picture in its own proportions, never
cropped or stretched, no taller than 80% of the viewport.

#### Scenario: Portrait picture
- **GIVEN** an author who picked a portrait picture in the add or edit form
- **WHEN** the preview shows
- **THEN** the whole picture is visible with its proportions kept
