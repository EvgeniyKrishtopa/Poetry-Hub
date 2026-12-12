# Proposal: ui-polish-and-theme-switcher

## Why

The owner's walk through the site found rough edges before the first deploy: the home page offers
«Стать автором» to people who already are authors, illustrations are cut off, the cookie panel appears
abruptly and blends into the page, and a reader cannot choose the colour theme.

## What Changes

- FR-1: the second hero button depends on the visitor. Guest: «Стать участником» to `/login`.
  Signed in without a public author profile: «Стать автором» to `/account/author`. Public author:
  «Добавить стихи» to `/account/poems/new`.
- FR-2, FR-3: titles in «Последние публикации» and names in the `/authors` list grow slightly and move
  right on hover and keyboard focus.
- FR-4, FR-5, FR-6: the cookie panel slides in and out, gets a close icon button that counts as
  «Только необходимые», and gets a background that stands out from the page.
- FR-7: a poem's illustration is shown whole: on the poem page, in the home cards and in the form preview.
- FR-8, FR-9: a theme toggle button in the header (icon only, light or dark; the theme follows the
  device until the first press), the press remembered in the browser; a captcha widget shown after a press
  follows the theme in effect (part of FR-8).
- FR-10: the header logo follows the theme in effect (visual-identity FR-1).
  FR-8 changed 2026-12-11 (owner): the first plan was a three-choice select («Как на устройстве», «Светлая», «Тёмная»)
  with a monitor icon; the owner asked for a simple toggle without the device item and without the icon.
- FR-11: neighbouring home sections never share a background, whichever sections are absent.
- FR-12: the captcha widget is centred in every form that shows it, compact where the column is under 300 px
  (owner, 2026-12-11).
- FR-13: the tab icon has a light and a dark variant that follows the device setting, not the header's theme
  choice, because the browser's tab colour follows the device (owner, 2026-12-11).
- FR-14: the cookie panel is fixed to the bottom of the viewport, out of the page's flow, with scroll room kept
  so the end of the page and the footer stay reachable, and it leaves out the privacy link on `/privacy` itself
  (owner, 2026-12-11; recorded in design D6 and the cookie-consent delta).

Non-functional requirements: NFR-1 reduced motion, NFR-2 no layout shift on hover, NFR-3 the home page
stays prerendered and its sections cached, NFR-4 tokens only and AA contrast in both themes, NFR-5 the
new controls work by keyboard and have accessible names.

## Capabilities

### New Capabilities
- `theme-selection`: the reader's choice of colour theme and how the site applies and remembers it.

### Modified Capabilities
- `home-sections`: hero button by visitor, cover shown whole, section backgrounds alternate.
- `cookie-consent`: movement, close button, distinct background, fixed out-of-flow place, no self-link on `/privacy`.
- `interaction-styling`: grow-and-shift hover on latest titles and directory names.
- `author-poems`: the illustration is no longer cropped.
- `visual-identity`: the header logo follows the chosen theme, and the tab icon follows the device theme.
- `home-banner`: the fallback hero's second button depends on the visitor.
- `layout-consistency`: the cookie panel heading shares its row with the close button; the captcha is centred.
- `poem-management`: the form preview shows the whole picture.

## Impact

- `src/app/layout.tsx`, `src/app/globals.css`, `src/app/icon.svg`, new `src/features/theme/`.
- `features/home`, `features/cookie-consent`, `features/authors`, `features/poems`, `shared/config`,
  `features/poem-management`, `features/site-header`, `shared/ui/TurnstileField`.
- Tests that parse the dark token block of `globals.css`.
- No database, API or dependency change.
- Screens change, so a Claude Design brief is due after Gate 2 and the test plan (`docs/claude-design.md`).

## Out of Scope

- A theme stored in the account or synced between devices or open tabs.
- New home sections, new home content, or a new section order.
- The closing invitation «Присоединиться к проекту», which keeps leading to `/signup`.
- Hover changes on home author cards and featured cards.

## Mockups

Claude Design canvas, page «80 · доработки», sent by the owner on 2026-12-11: <https://claude.ai/artifact/GCN2BZQF5eG454fA1PZG8z>.

| Screen | Board |
| --- | --- |
| Header: theme control (the board's pill select is replaced by a toggle button, owner, 2026-12-11) | `XtHeader` |
| Home hero: second button | `XtHero` |
| Home: section backgrounds, all sections | `XtHome` |
| Home: without «Авторы проекта» | `XtHome2` |
| Latest titles and `/authors` names: hover and focus | `XtHover` |
| Poem page: pictures | `XtImages` |
| Home cards and form preview: pictures | `XtImages2` |
| Cookie panel | `XtCookie` |

Not taken from the mockup (owner, 2026-12-11): the inverted panel (it stays light: `card-bg` fill, top border, shadow); «Принять все» filled against an outlined «Только необходимые» (both
stay alike), and the panel's saving state with a spinner. The theme toggle's accessible name is «Тёмная тема» (owner,
2026-12-11, replacing «Тема оформления» with the move from a select to a toggle; the board says «Тема»).

FR-12 and FR-13 were added on 2026-12-11 without a board: the captcha is centred (compact where 300 px do not fit),
and the dark tab icon takes the colours of the dark logo (`public/logo-dark.svg`) on a `#131211` disc.

## Open Questions

None yet.
