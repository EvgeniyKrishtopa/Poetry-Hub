# Proposal

## Why

The site looks like a default template: purple accent, system-like type, plain buttons, no logo and the starter
favicon. A poetry portal needs its own identity: modern first, with a hint of retro and steampunk.

## What Changes

- A header logo: a mark (notebook and pen in a copper ring) followed by the name «Поэтический Хаб».
- A new tab icon: the same mark without the name. The tab title keeps the existing «… | Поэтический Хаб» form.
- **BREAKING (visual)**: graphite, warm white and copper replace the purple accent and the white/black page, in both
  the light and the dark theme.
- Type: Prata for headings, the home banner and poem, collection and author titles; Noto Sans for text. Replaces
  Geist Sans and Literata.
- Poem, collection and author title links turn red smoothly on hover.
- Header and footer menu items sway, change colour and look bolder on hover.
- A pen cursor over links and buttons.
- Soft pill buttons with a smooth hover; a copper variant with a round arrow badge marks main actions; a new
  outline variant for two edit actions and the Google sign-in.
- Cards get a copper border and a small lift on hover; home section headings get a thin copper rule.

## Mockups

`mockup.html` in this folder, approved by the owner on 2026-12-08. It replaces the Claude Design step. It shows the
header, footer, a hero, cards and every button in both themes; other screens follow the same tokens.

| Screen | Source |
| --- | --- |
| Header, footer, cards, section heading, buttons, cursor, hover effects | `mockup.html` |
| Every other screen | tokens, type and buttons of `mockup.html` applied to today's layout |

Not taken from the mockup: its hero (drawing, split layout, eyebrow line, headline), genre chips, author initials
and sample texts. The real hero keeps the CMS photo, overlay and centred layout.

## Requirements

Functional:

- FR-1: header logo.
- FR-2: tab icon.
- FR-3: graphite, warm white and copper palette, no purple or blue.
- FR-4: two type roles.
- FR-5: red hover on poem, collection and author titles.
- FR-6: header and footer item hover.
- FR-7: pen cursor.
- FR-8: soft pill buttons with a smooth hover change.
- FR-9: copper variant on main actions.
- FR-10: card and section heading accents.

Non-functional:

- NFR-1: colours and font families come from design tokens.
- NFR-2: WCAG AA contrast in both themes.
- NFR-3: no movement under reduced motion.
- NFR-4: hover never shifts layout.
- NFR-5: fonts and images are served from the site itself; no new runtime dependency.

Acceptance criteria are the Given/When/Then scenarios in `specs/`.

## Capabilities

### New Capabilities

- `visual-identity`: logo, tab icon, palette and type.
- `interaction-styling`: title and menu hover, cursor, button looks, card and heading accents.

### Modified Capabilities

- `home-sections`: the section headings use the new display face.
- `author-poems`: title links turn red on hover instead of accent.
- `site-header`: the text wordmark becomes the logo image (mark and outlined name); the menu-motion requirement no longer forbids item hover.

## Out of Scope

- Layout, page structure, copy and behaviour of any screen, the home hero's photo layout included.
- The social share image `public/og-default.png`, e-mail templates, an Apple touch icon.
- A theme switcher. The system light/dark setting stays the only switch.
- The Google mark's own colours.

## Impact

`src/app/globals.css`, `src/app/fonts.ts`, root and global-error layouts, `src/app/favicon.ico` and a new
`src/app/icon.svg`, `public/` (logo, cursor), `shared/ui/Button`, `ImagePicker`, `Dialog`, `contact`, `cookie-consent`, the admin ground-choice dialog (cursor), header and footer
stylesheets, title lists in `home`, `authors`, `poems`, `collections`, `collection-management`, `work-ordering`,
style tests, `docs/design-system.md`. No data, API or dependency change.

## Risks

- A custom cursor or a display face can hurt legibility; both are checked in a browser before sign-off.
- Prata ships one weight, so headings are not bold.
- Warm backgrounds can break contrast; the contrast test is extended first.
