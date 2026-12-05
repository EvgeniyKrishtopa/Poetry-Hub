# Proposal

## Why

The design does not hold together across screen sizes. Below 600 px the header's wordmark sits on the left and
the navigation on a second row at the right, and with an admin session it wraps further. Headings, buttons and
paddings keep nearly their desktop size on a phone. Buttons in column layouts stretch to the full width. Blocks
on one page start at different left and right edges (on `/login` the form column is narrower than the header and
the breadcrumbs; on `/` the sections use two widths). Poem texts are set in italic, which the owner reads as
handwriting and wants gone. The owner asks for every page to be checked and the current design refactored.

## Requirements

Full text and Given/When/Then scenarios are in the spec deltas.

| ID | Requirement |
| --- | --- |
| site-header FR-1 | Header type and spacing shrink with the viewport |
| site-header FR-2 | Below 640 px the navigation collapses into a menu button |
| site-header FR-3 | Opening and closing the menu |
| site-header FR-4 | The menu and the leave guard |
| site-header FR-5 | The menu moves on springs |
| site-header NFR-1 | One server-rendered navigation; pages stay prerendered |
| form-motion FR-1 | Email, password and contact form fields move on springs |
| form-motion NFR-1 | Movement is optional |
| layout-consistency FR-5 | A button is as wide as its label |
| layout-consistency FR-6 | One page column: shared left and right edges |
| layout-consistency FR-8 | Headings, text, buttons and spacing shrink on narrow screens |
| layout-consistency FR-9 | Every page is checked against these rules |
| layout-consistency NFR-2 | Sizes are defined once, as shared tokens |
| layout-consistency FR-10 | The cookie panel's answers stand under its text |
| heading-motion FR-11 | A weight wave on the home page's section headings |
| heading-motion NFR-3 | The wave is optional and free |
| cookie-consent FR-5 | Failed save (modified) |
| poem-management edit-poem NFR-4 | Accessible edit flow (modified) |
| author-poems FR-7 | Poem text is upright |

## What Changes

- The header becomes its own feature, `site-header`. Its font sizes and spacing scale with the viewport width.
- Below 640 px the navigation collapses behind a menu button (a disclosure panel under the header).
- Headings, large text, buttons, page paddings and section gaps shrink smoothly with the viewport on every page,
  with readability and tap-size floors.
- Every button and button-looking link is only as wide as its label plus padding, on every screen width,
  including the places that are full width today: the home hero and the cookie panel on phones, the Google
  button, and dialog actions stacked on phones.
- Header, breadcrumbs, page content, home sections, cookie panel and footer share one column, so their left and
  right edges line up. Narrow forms keep their width but start at the column's left edge; the sign-in and sign-up
  forms stand in the middle of the page instead (owner's decision, 2026-12-05).
- The phone menu opens on springs, and email, password and all contact form fields lift their label on focus and
  shake their input box on an error (owner's request, 2026-12-05).
- The cookie panel's text spans its column and the two answers stand under it, in a row at the right edge from
  760 px (owner's request and decision, 2026-12-05).
- Each section heading of the home page runs one weight wave when it comes into view (owner's request and decisions,
  2026-12-05).
- Poem text (page and editor preview) is upright. Emphasis an author marks with «Курсив» becomes italic. The
  epigraph stays italic.
- Every page, in every session role, is checked in a browser at fixed widths, and what breaks the rules above is
  fixed.

### Out of scope

- A new visual identity: colours, fonts and the content of pages stay.
- New navigation items, a sticky header, a theme switch, search.
- The italic quote style of the author's «О себе».
- The centred composition of the home hero (`home-banner` FR-B6) and of the closing invitation.

## Capabilities

### New Capabilities

- `site-header`: the header's layout, scaling and mobile menu.
- `layout-consistency`: button width, the shared page column, fluid sizes and the page check.
- `form-motion`: the movement of email, password and contact form fields.
- `heading-motion`: the weight wave on the home page's section headings.

### Modified Capabilities

- `author-poems`: how a poem's text is set.
- `cookie-consent`: the failed-save notice stands at the top of the panel.
- `poem-management`: the edit page's leave dialog returns focus to the blocked link in every browser.

## Impact

- New `src/features/site-header/`; `src/app/layout.tsx` composes it.
- `src/app/globals.css` (fluid text and spacing tokens, spring tokens).
- `shared/ui/TextField` (email and password movement).
- `AuthStatus`, `AccountLink`, `SignOutButton` (auth), `AuthorsNavLink` (authors), `AdminNavLink` (admin): nav
  items become direct children of the header's `nav` and inherit its size.
- `shared/lib/header-menu`: the close-menu context `HeaderMenu` provides and `SignOutButton` calls.
- `HomeFeaturedWorks`, `HomeAuthors`: at most two cards per row.
- Both leave guards (poem-management, collection-management) focus the link they block.
- `SectionHeading`, `HomeHero` (home) and `MarkdownText` headings read the shared tokens.
- `src/shared/ui/Button/Button.module.css` (also `ButtonLink`), and the callers that force full width.
- Layout classes of pages, skeletons, home sections, breadcrumbs, footer, cookie panel.
- `src/shared/ui/MarkdownText/MarkdownText.module.css`.
- `features/home` (`SectionHeading` and the wave), the Literata font in the root layout (the variable file in place
  of two fixed weights), `features/cookie-consent` (`CookieConsentPanel` layout).
- `docs/design-system.md`, `docs/architecture.md`. No data, API, auth or dependency changes.

## Mockups

Approved Claude Design canvas: https://claude.ai/artifact/GCN2BZQF5eG454fA1PZG8z#page-dcb81aee8d83 (artifact
version 1796407618-143e). Each screen has a light and a dark board with frames at 320, 390, 640, 896 and 1440 px.

| Screen | Boards |
| --- | --- |
| Header and menu | 71: `RfHeaderL`, `RfHeaderD` |
| Home, and home with empty sections | 72: `RfHomeL`, `RfHomeD`, `RfHome2L`, `RfHome2D` |
| Sign in, sign up, new password | 73: `RfAuthL`, `RfAuthD` |
| Poem page, editor preview, loading | 74: `RfPoemL`, `RfPoemD` |
| Workshop | 75: `RfWorkshopL`, `RfWorkshopD` |
| Edit form: changes, saving, failure, offline, loading | 75: `RfEditL`, `RfEditD`, `RfEdit2L`, `RfEdit2D` |
| Unsaved-changes dialog | 76: `RfDialogL`, `RfDialogD` |
| Cookie panel and footer | 77: `RfCookieL`, `RfCookieD` |

Where the code deliberately differs from the boards (owner's decisions, 2026-12-04): the footer stays as today
(`site-footer` FR-3: one item per line below 600 px, a row from 600 px; the boards wrap the items and switch at
760 px); «Выйти без сохранения» stays a `danger` button (the board draws it `ghost`). The menu button's
accessible name stays «Меню» (the board says «Открыть меню»). Owner's decision, 2026-12-05: below 760 px the two
cookie answers are stacked at the left edge with equal widths (the board draws them label-wide, on the right), and the failed-save notice stands at the top of the panel across its
column (the board draws it above the answers). The header follows board 71 in the two looks the requirements do
not name (owner's decision, 2026-12-05): a hairline under it, and «Войти» in the text colour like the other
items, the accent colour on hover only. The sign-in and sign-up forms are centred on the page with their buttons
and the texts under them centred (owner's decision, 2026-12-05; board 73 draws them at the column's left edge).
Spacing follows the boards where it differs from the earlier site (owner's decision, 2026-12-05): 24 px above the
breadcrumb trail, 24 px under the headings of the home's about and latest sections, and 64 by 32 px inside the
closing invitation's frame, all shrinking on narrow screens. Below 896 px the closing invitation's frame spans the
screen's full width, without side borders or rounded corners (owner's decision, 2026-12-05; board 72 draws it
inside the column).

Motion (owner's request and decisions, 2026-12-05) comes from https://designbookmark.com/motion/dynamic-menu and
https://designbookmark.com/motion/springy-input, movement only: the header and the fields keep the approved look,
the menu icon becomes the sample's two bars, and no field's text is hidden or redrawn.

The cookie panel with its answers under the text and the heading wave have no board of their own: the owner
described both (2026-12-05). The wave's movement comes from https://designbookmark.com/motion/weight-wave, with our
font, colours and resting weight; the sample's endless sweep and pointer following become one pass on coming into
view, and its dimming of the letters outside the swell is left out.

## Open Questions

None yet.
