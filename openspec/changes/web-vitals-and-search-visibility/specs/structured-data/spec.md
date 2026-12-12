# Spec Delta

## Purpose

Describes public pages to search engines and answer crawlers in schema.org JSON-LD, built only from content the page already shows to everyone.

## ADDED Requirements

### Requirement: Public pages carry JSON-LD (web-vitals-and-search-visibility FR-5)
The server's response, a streamed part included and never added by a client script, SHALL hold `application/ld+json` with: home, `WebSite` (`name`, `url`, `description`) and `Organization` (`name`, `url`, `logo` `/og-default.png`); an author page, `ProfilePage` (`url`) whose `mainEntity` is the `Person` (`name`, `url`, and `description` from «О себе» and `image` from the photo when the author has them); a poem page, `CreativeWork` with name, author, `datePublished`, `dateModified`, `inLanguage` `ru`, canonical `url`, and genre and image when the poem has them; a collection page, `CollectionPage` (`name`, `url`, `author`, `description` when it has one, and `hasPart` with each shown poem's name and `url`); every indexable page with a breadcrumb trail (the authors list, author, poem, collection, about and privacy pages, not `/login`, `/signup` or `/reset-password`), `BreadcrumbList`. All URLs SHALL be absolute.

#### Scenario: Poem page
- **GIVEN** a public poem «Вечер» of an author, with a genre and an illustration
- **WHEN** its HTML is requested
- **THEN** one `CreativeWork` names «Вечер», its author with the author page's URL, both dates, the genre and the image
- **AND** a `BreadcrumbList` lists the trail's items in order, each with its `name` and `position`, and an `item` URL only for those the trail shows as links

#### Scenario: Home
- **GIVEN** the home page
- **WHEN** its HTML is requested
- **THEN** it holds a `WebSite` and an `Organization` with the site's name and absolute URL, the latter with the `logo`

#### Scenario: Author page
- **GIVEN** a public author with a photo and no «О себе» text
- **WHEN** the author page's HTML is requested
- **THEN** its `ProfilePage.mainEntity` is a `Person` with the name, URL and `image`, and no `description`

#### Scenario: Collection page
- **GIVEN** a public collection with two poems and no description
- **WHEN** its HTML is requested
- **THEN** its `CollectionPage` names the collection and its author, lists both poems in `hasPart` with their URLs, and has no `description`

#### Scenario: Nothing to describe
- **GIVEN** a poem address that names no poem, or a read that fails
- **WHEN** the page renders
- **THEN** it holds no `CreativeWork`
- **AND** a breadcrumb trail that is still shown keeps its `BreadcrumbList`

#### Scenario: Private pages carry none
- **GIVEN** a signed-in author
- **WHEN** a page under `/account` renders
- **THEN** its HTML holds no `application/ld+json`

### Requirement: User text stays inside the data block (web-vitals-and-search-visibility NFR-2)
Text written by a user SHALL be serialised so that it cannot end the script element or add markup.

#### Scenario: Hostile title
- **GIVEN** a poem titled `</script><img src=x onerror=alert(1)>`
- **WHEN** its page renders
- **THEN** the HTML holds no such element, and parsing the JSON-LD block gives the title back unchanged
