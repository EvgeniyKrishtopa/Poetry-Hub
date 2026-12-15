# page-speed Specification

## Purpose
TBD - created by archiving change web-vitals-and-search-visibility. Update Purpose after archive.
## Requirements
### Requirement: The main image is requested first (web-vitals-and-search-visibility NFR-1)
The home hero photo, the author photo and the poem illustration SHALL be requested with high fetch priority. The header logo SHALL NOT be loaded lazily.

#### Scenario: Hero photo
- **GIVEN** the home page
- **WHEN** its HTML is rendered
- **THEN** the hero image and its preload carry `fetchpriority="high"`

#### Scenario: Author photo and illustration
- **GIVEN** an author with a photo and a poem with an illustration
- **WHEN** the author page and the poem page are rendered
- **THEN** the photo and the illustration carry `fetchpriority="high"`

#### Scenario: Logo
- **GIVEN** any page
- **WHEN** the header renders
- **THEN** no logo image has `loading="lazy"`

