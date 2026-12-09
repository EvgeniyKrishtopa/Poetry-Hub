# Design

## Context

Colours, fonts and sizes already flow from `src/app/globals.css` to Tailwind and CSS Modules, and every text
button goes through `shared/ui/Button`. So the upgrade is mostly token values plus a few shared rules. Values and
drawings come from the approved `mockup.html`; this document fixes where they go.

## Goals / Non-Goals

Goals: one place per look decision; no new module, dependency or client JavaScript.
Non-goals: a theming system, an animation library, layout changes.

## Decisions

### D1. Palette by changing token values
Existing token names stay with new values, so components need no edit. `--accent` keeps meaning "interactive
colour" and is copper. Alternative, new names everywhere: a large rename with no visible gain.

| Token | Light | Dark |
| --- | --- | --- |
| `--background` | `#f7f5f1` | `#131211` |
| `--foreground` | `#1d1b19` | `#f1ece4` |
| `--muted` | `#6d665e` | `#a79e92` |
| `--surface` | `#efebe4` | `#25221f` |
| `--border` | `#e4ddd2` | `#302c27` |
| `--accent` | `#905222` | `#d6975a` |
| `--accent-foreground` | `#fbf8f3` | `#17140f` |
| `--danger`, `--title-hover` | `#b02a1e` | `#ff705c` |
| `--on-danger` | `#ffffff` | `#17140f` |
| `--card-bg` (now its own value) | `#ffffff` | `#1c1a18` |
| `--card-bg-hover` | removed | removed |
| `--copper-light`, `--copper-mid`, `--copper-deep` | `#eec095`, `#d49359`, `#c27e45` | same |
| `--on-copper` | `#241305` | same |

The light accent and red are darker than the mockup's (`#a8622b`, `#c02f22`), which fall under 4.5:1 on the page and
on tints. `--surface` stays darker than the light page, unlike the mockup's white, because skeletons, bands and
hover fills rely on it; cards are white through `--card-bg`. `--success` keeps its value if the contrast test passes.
Cards no longer change fill on hover (FR-10 gives border and lift), so `--card-bg-hover` and its utility go; in both
themes `--surface` differs from `--card-bg`, so cover and photo placeholders stay visible. `--accent-foreground` is
now only the text on the primary button's graphite fill. Colour tokens are six-digit hex, because the contrast test
reads only that form; the copper tokens are repeated in the dark block, which the test reads on its own.

Focus rings: one rule in `@layer base`, `:where(a[href], button, [role="tab"], summary, select):focus-visible`,
draws a 2 px `--accent` outline, so no element falls back to the browser's blue ring. Outlines that components set
themselves still win.

### D2. Fonts declared in `src/app/fonts.ts`
Prata and Noto Sans move there (through `next/font/google`, which self-hosts them, `cyrillic` subset) and both the
root layout and `global-error.tsx` use them. Tokens: `--font-sans` (Noto Sans), `--font-display` (Prata). `h1` and
`h2` get the display face by one rule in `@layer base`; titles and names that are not headings opt into
`font-display`. The `Dialog` title is already an `h2`. Geist Mono stays; `--font-serif` and Literata are removed.

Unlayered CSS Module rules beat the base rule, so the `font-family: var(--font-serif)` declarations in
`SectionHeading.module.css` and `HomeHero.module.css` are deleted. Prata has one weight: the base rule sets
`font-synthesis-weight: none` on `html` (Noto Sans has real weights), so no bold class on a heading, card title or
the header name ever fakes a bold. Titles and names
in breadcrumbs and on admin screens keep the text face; admin page headings follow the base rule.

### D3. Logo and icons as static files
Decided with the owner on 2026-12-09, replacing the first plan (a mark-only `logo-mark.svg` next to the name as live
text): the owner supplied the finished drawings, with the name already outlined. `public/logo-light.svg` and
`public/logo-dark.svg` each hold the mark and the name; `SiteHeader` shows them through `getImageProps` from
`next/image` (unoptimised, `alt` «Поэтический Хаб») inside a `<picture>` whose `<source>` carries
`media="(prefers-color-scheme: dark)"`. The theme follows the browser's scheme alone (`globals.css` has no manual
switch), so the media query is the whole switch, only one file is fetched, and no colour literal enters component
code. The files' colours are fixed in the drawings (a static image is exempt from NFR-1). The lettering is outlines, so
the logo needs no font and NFR-5 holds. The logo's height follows the header size tokens (32 to 40 px), its width
follows the drawing's ratio. Icons use Next's file convention: `src/app/icon.svg` (the mark on a filled warm-white
disc, no theme switch) and a `src/app/favicon.ico` drawn the same, rasterised from `icon.svg`. The supplied files carry
a provenance block in `<metadata>`; it is removed, since it is not drawing and would be sent with every page. `:root`
declares `color-scheme: light dark` so native controls follow the theme; they are checked in the browser.

### D4. One cursor rule
A rule in `globals.css`, `@layer base`, inside `@media (hover: hover) and (pointer: fine)`, selecting with
`:where()` links, enabled buttons, tabs, `select`, `summary`, and labels that open a control (radio, checkbox and
file labels, never a text field's label):
`cursor: url("/cursor-pen.svg") 2 2, pointer` (the drawing of `mockup.html`). Being in the base layer lets utilities (`cursor-grab`) and
CSS Modules win. Existing `cursor-pointer` utilities and the `cursor: pointer` in `HeaderMenu.module.css`
would override it, so they are removed. The image is at most 32×32; if a target browser ignores SVG cursors, a PNG
`url()` is listed after the SVG and before `pointer`. `npm run build` must leave the `url()` path unchanged.

### D5. Menu hover without reflow
- Bolder look: `text-shadow` of a fraction of an em in `currentColor`, not `font-weight`, which would widen the
  item and push its neighbours.
- Sway: a keyframe on the `rotate` property (0.55 s: -3°, 2.5°, -1°), not `transform`, which the phone menu already uses on the nav's
  direct children. Header items are already flex boxes; only the footer's inline links get `display: inline-block`,
  set at rest.
- Placement: `HeaderMenu.module.css` (`.nav a`, `.nav button:enabled`) and `SiteFooter.module.css`
  (`.list > li > a`, `.list > li > button:enabled`). Child combinators matter in the footer: the contact dialog is
  rendered inside a list item and its buttons must not react. `:enabled` keeps a disabled item still. The two
  features repeat a few lines instead of sharing a module.
- The reduced-motion block goes after the `.list` rules (the footer style test reads what precedes the first
  `@media`).
- The sway sits inside `@media (prefers-reduced-motion: no-preference)`.
- Hover selectors (colour, bolder look, sway) sit inside `@media (hover: hover)`; the same three apply on
  `:focus-visible`, outside it.

### D6. Buttons
`Button.module.css` keeps the pill radius and changes the variants as `mockup.html` draws them. `ButtonVariant`
gains `copper` and `outline`. `copper` draws its arrow badge with `::after` (`content: "→" / ""`, so it is not read
aloud) and darkens with `filter: brightness()`, because a gradient cannot transition. Sizes, one-line label and
40 px minimum stay; the badge is sized in em to fit both sizes. Every variant rises 1 px on hover and shrinks to 0.97 on press, as the mockup draws; the lift, press and arrow
turn are removed under reduced motion; they move only the button itself.

`danger` keeps the selectors and tokens the delete-poem tests read: at rest `color: var(--color-danger)` on
`color-mix(in srgb, var(--color-danger) 12%, transparent)`; `.danger:hover` has
`background: color-mix(in srgb, var(--color-danger) 85%, black)` and `color: var(--color-on-danger)`. The contrast
test adds the resting tint on `background` and `surface`. `outline` draws its border as an inset `box-shadow`, as
`onImage` does, so it is no taller than its neighbours.

The hero keeps `onImage` for «Стать автором»; `outline` is never placed on a photo. Icon buttons (menu, dialog close, drag handles), `ImagePicker`'s
label and status pills keep their shapes.

### D7. Title hover
The `--title-hover` token, applied with utilities (`hover:text-title-hover`, `group-hover:` on whole-card links,
the focus-visible pair) and a colour transition at each title in its own feature. No new shared component: the
lists differ in markup.

`BoardRow.module.css` colours its title with its own unlayered `:hover` rule, which beats any utility; there the
module's `:hover` and `:focus-visible` colour changes to the token instead.

### D8. Test markers
The delta specs reuse identifiers of the archived capabilities (`FR-1`, `NFR-4`), so `implements` markers on tests
name the capability too.

### D9. Card and heading accents (FR-10)
`WorkCard`, `AuthorCard` and `SectionHeading` get the rules in their own CSS Modules. The link stays still and its
inner box rises, so the hit area never moves from under the pointer. Hover sits inside `@media (hover: hover)`,
`:focus-visible` outside it, and the rise only under `prefers-reduced-motion: no-preference`. The rule is a
`::after` on `SectionHeading`'s default size only, so the closing invitation (`size="large"`) has none.

## Sequence diagrams

None: no flow crosses a client/server or service boundary.

## Contrast checking

The token test adds title hover on `background` and on `surface`, and accent text on `surface`, `--on-copper` on `--copper-light` and `--copper-deep`,
`--accent-foreground` on `--foreground`, `--muted` as text on `--surface`, and the danger button's resting tint on
`background` and `surface`. Computed hover
states (`color-mix` shifts, the copper `filter`) are checked in the browser, except the danger hover mix, which the
existing test already computes.

## Risks / Trade-offs

- Two web font families → only the weights used are loaded.
- `text-shadow` bold is an approximation → checked against the mockup in the browser.
- Cursor support differs by browser → the keyword fallback always applies.
- Whole-site colour change → every page is checked in both themes before sign-off.

## Migration Plan

Frontend only. Rollback is reverting the merge.
