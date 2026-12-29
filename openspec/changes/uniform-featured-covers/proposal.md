# Proposal

## Why

The featured poems on the home page look uneven: each cover keeps its picture's own ratio, so one portrait picture
makes its card more than twice as tall as its neighbour and leaves an empty half in it. A poem without a picture shows
a grey box with an icon, which reads as something that failed to load.

## What Changes

- Every cover in «Избранные произведения» has the same 3:2 shape, so all covers are equally tall at a given width.
- A picture of another shape fills the box without distortion: a taller one loses its bottom, a wider one loses
  its sides equally. This replaces the earlier decision to show the whole picture on the card
  (ui-polish-and-theme-switcher FR-7); the owner chose it on 2026-12-29 from three variants shown on the live page.
- A poem without a picture shows one shared picture shipped with the site instead of the icon.

## Requirements

### FR-1: Covers of one height
Every cover in the featured section is a 3:2 box as wide as its card. The picture fills it, undistorted.

- **Given** chosen poems with a portrait, a landscape and a square picture, **When** a visitor opens `/` at 320 px
  or at 896 px, **Then** all covers have the same height and width, and the
  cards of one row still end at the same bottom edge.
- **Given** a picture taller than 3:2, **When** its card is shown, **Then** the top of the picture is visible across
  its full width and only the bottom is cut.
- **Given** a picture wider than 3:2, **When** its card is shown, **Then** its full height is visible and both sides
  are cut equally.
- **Given** a picture that loads late, **When** the page renders, **Then** the cover box already has its final size.

### FR-2: Shared picture for poems without one
A featured poem without a picture shows the site's placeholder picture in the same 3:2 box.

- **Given** a chosen poem without a picture, **When** a visitor opens `/`, **Then** its card shows the placeholder
  picture, as tall as the other covers, and no icon.
- **Given** two chosen poems without a picture, **When** a visitor opens `/`, **Then** both show the same picture.
- **Given** the light or the dark theme, **When** the card is shown, **Then** the same picture is used.

### NFR-1: Placeholder weight and accessibility
The placeholder is decorative and light enough for a phone.

- **Given** the placeholder card, **When** its image is read by assistive technology, **Then** the image has an empty
  `alt`, and the card's link is still named «title, author».
- **Given** the shipped file, **When** it is checked, **Then** it is a 3:2 JPEG at least 1200 px wide and at most
  400 KB.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `home-sections`: the cover's shape, how a picture fills it, and the placeholder (FR-1, FR-2, NFR-1).

## Out of Scope

- The two-line cap with «…» on a title and an author name: it already works on the cards
  (`layout-consistency`, long-title-overflow FR-4). Checked on the live site on 2026-12-29; no change.
- The poem page and the picture preview in the poem forms: they keep showing the whole picture.
- Letting an author choose which part of the picture stays visible on the card.
- The placeholder of an author without a photo.

## Impact

- `src/features/home`: `WorkCard`, `home.constants.ts`, tests.
- `public/poem-cover-placeholder.jpg`: a new file, made from the owner's picture (received on 2026-12-29 as a
  2.3 MB PNG, 1536 × 1024).
- `tests/web-qa-scenarios/home-sections.spec.ts`, `docs/design-system.md`.
- No data, API or dependency change.

## Test Plan

| Requirement | Tests | Level |
|---|---|---|
| FR-1, one height at 320 px and 896 px, cards of a row end on one line | Every cover, whatever its picture, has the same fixed 3:2 box, card-wide, and the card fills its row's height | unit |
| FR-1, taller picture keeps its top | The cover fills the box and is aligned to the top | unit |
| FR-1, wider picture is cut equally at both sides | The cover fills the box and stays centred horizontally: no side alignment is set | unit |
| FR-1, the box has its final size before the picture loads | The box's ratio is fixed and never taken from the file (no `auto` ratio) | unit |
| FR-2, a poem without a picture shows the placeholder, as tall as the others, no icon | The card renders the placeholder in the same box and no icon | unit |
| FR-2, the same criterion in a real browser | In `home-sections.spec.ts` the featured card without a picture has a loaded cover with a 3:2 box at 360 px and 1280 px | end-to-end |
| FR-2, two poems without a picture show the same one | Two such cards render the same source | unit |
| FR-2, the same picture in both themes | The card without a picture renders exactly one image, with no theme-dependent class or source | unit |
| NFR-1, empty `alt` and the link's name | The placeholder has an empty `alt`; the link is named «title, author» | unit |
| NFR-1, the file is a light 3:2 JPEG | The file in `public/` is a JPEG, 3:2, at least 1200 px wide, at most 400 KB | unit |

Unit tests see classes, not layout, and the seeded poems have no pictures, so how a portrait and a wide picture really
sit in the box is checked by eye in task 3.2.
