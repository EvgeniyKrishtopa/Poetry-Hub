# Spec Delta

## ADDED Requirements

### Requirement: The form preview shows the whole picture (ui-polish-and-theme-switcher FR-7)
The illustration preview in the add and edit forms SHALL show the whole picture in its own proportions, never
cropped or stretched, no taller than 80% of the viewport, with the frame matching the picture and its left edge on the
same line as the form's fields, so no empty band stands beside it.

#### Scenario: Portrait picture
- **GIVEN** an author who picked a portrait picture in the add or edit form
- **WHEN** the preview shows
- **THEN** the whole picture is visible with its proportions kept, and its left edge is on the same line as the fields above and below it
