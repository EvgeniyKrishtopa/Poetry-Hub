# Spec Delta

## MODIFIED Requirements

### Requirement: Static hero fallback (FR-B5)
When the banner cannot be loaded for any reason, the hero SHALL show the site name as the `h1`, the static site description beneath it, and the photo shipped with the site (all three kept in the project itself, so the hero never depends on Contentful being up); the button «Читать произведения» (to `/authors`) and the second button that depends on the visitor (home-sections FR-1, ui-polish-and-theme-switcher FR-1) SHALL still work. Neither is editable in Contentful. The second button stands in a place of one width, so the pair may sit a few pixels off the centre line, and when the session cannot be checked the place stays empty.

#### Scenario: CMS unavailable
- **GIVEN** the banner request fails with any failure kind
- **WHEN** a visitor opens `/`
- **THEN** the `h1` reads "Поэтический Хаб", the static description and the shipped photo are shown, and the buttons are present
