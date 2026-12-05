# Design

## Context

The header is inline in `src/app/layout.tsx`. It composes `AuthorsNavLink` (authors), `HeaderAuthLinks`
(auth, session read on the server inside Suspense) and `AdminNavLink` (admin, its own Suspense). The app runs
with Cache Components, so the header shell is prerendered. The edit pages' leave guard
(`use-leave-guard.ts` in poem-management and collection-management) cancels disallowed link clicks with a
document capture listener plus `stopPropagation`, and «Выйти» asks it through `shared/lib/leave-guard`. Most
text sizes and paddings are Tailwind's default scale written per component; the home headings and hero
(`SectionHeading`, `HomeHero` modules), the headings in `MarkdownText` and a few arbitrary classes hold their own
values, and `--section-y` and the hero step at 768 and 1024 px. Only the cookie panel scales fluidly.

## Goals / Non-Goals

**Goals:** one coherent responsive design on every page from 320 px; a header with a mobile menu; label-sized
buttons; one page column; upright poems.

**Non-Goals:** see the proposal's Out of scope. No new dependency or layout component library.

## Decisions

### D1. A `site-header` feature with slots

`src/features/site-header/` holds `SiteHeader` (Server Component: wordmark and layout) and `HeaderMenu`
(Client Component: the menu button and the navigation container). The navigation items arrive as `children`
from the root layout, so `site-header` imports no other feature and the items stay server-rendered. It mirrors
`site-footer`. Alternative: keep it inline in the layout; rejected, since the menu adds client state and tests,
and `app/` is routing only.

### D2. One navigation in the DOM, switched by CSS

The same `<nav>` is a row from 40em and a collapsible panel below it; only CSS decides which. The server slots
are never rendered twice, so the session is read once, `is_admin()` is called once, and «Выйти» keeps one
failure state. A JavaScript media query is not used: it would differ between the prerendered shell and the
client. The closed panel is `visibility: hidden` (D10), so its items are out of the tab order. An empty nav child (the
session placeholder) takes no row in the panel.

Each item must be a direct child of the `<nav>`, and the header's size must reach it. So `AuthStatus`'s
signed-in branch returns a fragment instead of its own row, and the nav items (`AuthorsNavLink`, `AccountLink`,
`AdminNavLink`, «Войти», `SignOutButton`'s wrapper) drop their `text-sm` and inherit. `site-header` styles only
the nav and its direct children, never another feature's inner markup.

### D3. A disclosure, not a modal drawer

An icon `button` (two bars that cross, D10; accessible name «Меню») with `aria-expanded` and `aria-controls`
toggles the panel, a full-width sheet that overlays the page under the header, its items starting at the column's
left edge. No focus trap, scroll lock or backdrop: the menu holds at most four items. State is a local
`useState`; no store.

Closing:
- Escape, focus back to the menu button; the listener is on `document` and acts only when the event's target is
  inside the header or is `body`, so it ignores an open `dialog` (which treats Escape as «stay») and a keyboard
  drag on the work board;
- a pointer press outside the header, except inside an open `dialog`;
- activating a link of the header, the wordmark too (a native listener on the header, plain clicks only);
- any change of pathname: the wordmark, Back/Forward, a `router.push` from a leave dialog, a redirect after
  sign-out. A client child of `HeaderMenu` that renders nothing reads `usePathname()` inside its own
  `<Suspense fallback={null}>`, so the prerendered shell does not change under Cache Components.

«Выйти» is a button, so pressing it does not close the menu: a failure message and a leave-guard answer stay
visible, and focus can return to it. A successful sign-out closes the menu and focuses the menu button. The
address often does not change, so `HeaderMenu` provides a close callback through a small context in
`shared/lib/header-menu` (default: does nothing), and `SignOutButton` calls it only after an explicit success.
Neither feature imports the other. The same context offers an element under the header row, outside the
`<nav>`, and `SignOutButton` portals its failure message into it (with no provider it renders in place).

### D4. The leave guard and the menu

A blocked link is stopped in the capture phase, so the header's click listener never runs and the menu stays
open; closing the dialog returns focus to a visible link. An allowed link reaches the listener and closes the
menu; `next/link` cancels the clicks it navigates itself, so the listener must not skip default-prevented ones.
The outside-press and Escape rules skip `dialog` content for the same focus reason.

Safari does not focus a tapped link, and the prompt returns focus to `document.activeElement`. So both guards
focus the link they block before calling `onBlocked`. «Выйти» already focuses itself after «stay».

### D5. Fluid sizes as shared tokens

`globals.css` holds every fluid value as a `clamp()` of a rem part plus a vw part:
- `--text-lg` to `--text-4xl` redefined in `@theme`, from 320 to 896 px, today's value as the maximum, so
  existing `text-*` classes scale unedited;
- a page-title token replacing the `text-3xl sm:text-4xl` pairs, so there is no jump at 640 px;
- page side padding, page vertical padding and block gaps, 320 to 896 px;
- home display tokens (section heading, its large size, hero title, hero padding) and `--section-y`, 320 to
  1024 px, because today's largest values start at 1024 px.

`SectionHeading`, `HomeHero`, the `MarkdownText` headings and arbitrary heading sizes switch to these tokens.
Header values live in `site-header`'s CSS Module.

Buttons: `md` is 14 px at every width and `lg` uses a token (16 to 14 px), as the approved mockup shows.
Padding is in em, so `md` keeps the mockup's 8/16 px and `lg` goes from its 12/20 px down with its type (owner's
decision, 2026-12-05). A button is at least 40 px tall. The header's «Выйти» takes the navigation's size
instead (`SignOutButton`'s own CSS Module, two classes, since a conflict between two modules is decided by
specificity). The cookie panel drops its own ramp for the mockup's fixed 16 px title, 14 px text and 14 px
answers, in rem so they follow the reader's text size.

Floors: body text and `text-sm` do not shrink; text inputs stay at least 16 px (a smaller one makes iOS zoom);
menu items stay at least 44 px tall. Alternative: breakpoint classes per component; rejected, since it repeats
the same steps in dozens of files and drifts.

The 320 px minimums are listed in layout-consistency FR-8. Header navigation goes from 14 to 13 px in the row
and is 16 px in the panel.

### D6. Button width in the primitive

`width: fit-content` on `.button`. A flex or grid item with that width is not stretched, and the parent's
`items-center` / `self-end` still place it. The CSS Module outranks Tailwind's layered utilities, so every
`w-full` and `items-stretch` aimed at a button is removed rather than left dead. Dialog actions become one
wrapping, right-aligned row at every width, and so do the cookie answers from 47.5em. Below it the answers are a
left-aligned, one-column grid of `max-content` width with both buttons filling it, so they are equal (owner's
decisions, 2026-12-05): side by side they would not fit a 320 px screen with one-line labels. The failed-save notice is the panel column's
first child, above both the text and the answers (owner's decision, 2026-12-05); it reads on one line where the
column is wide enough and wraps on a phone. While it shows, the page keeps more scroll room under the panel.

### D7. One column

Header, breadcrumbs, every `main`, home sections, footer and cookie panel use the 896 px column
(`--measure-text`) with the same fluid side padding. Pages with a 384 px form keep that width as an inner block
at the column's left edge; on sign-in and sign-up that block is centred instead, with its buttons and the texts
under them centred in it, so the Google button takes no `edge` (owner's decision, 2026-12-05). A `ghost` button or link that starts or ends a row aligns its label, not its
padding box, with the column edge: `Button` and `ButtonLink` get an `edge` prop (`start` or `end`) that pulls
the button out by its own side padding, replacing the fixed `-ml-4` classes. «Выйти» needs the other edge in
each layout (end in the row, start in the panel), so `SignOutButton`'s own CSS Module sets those margins at
the 40em breakpoint instead of the prop. In the row it pulls the start side too, so the gaps between labels stay
the header's 12 to 16 px; its side padding is capped at the page padding, so it never leaves a 320 px screen.
The hero photo stays full bleed. Below 896 px the closing invitation's frame bleeds too: it pulls out by the
column's side padding and drops its side borders and corners. The breakpoint is in px, like `--measure-text`.
`--measure-wide` is removed if nothing
reads it afterwards. The home card grids go to at most two columns, so cards stay large in the narrower
column. Alternative: widen everything to 1152 px; rejected, since text pages would need their own
narrower inner column and the edges would differ again.

### D8. Upright poem

`.poem` drops `font-style: italic`; `.poem em` becomes italic; `.epigraph` sets italic itself, and emphasis
inside it is upright.

### D9. The page check

A table in the change folder lists every route with the session role that sees it, checked at 320, 390, 640,
896 and 1440 px against: no horizontal scroll, one column's edges, label-wide buttons, scaled headings, nothing
clipped or overlapping. Each finding is fixed in this change if it breaks one of these rules; anything else is
recorded in `docs/deferred.md` for the owner.

### D10. Motion in CSS

The menu and the fields take their movement from two components of designbookmark.com («Dynamic menu», «Springy
input»), movement only: our layout, colours and type stay (owner's decisions, 2026-12-05). Each spring is written
once in `globals.css` as a `linear()` easing and its duration, computed from the stiffness and damping; a test
recomputes them. CSS transitions replace the samples' animation loop: no timers, no inline styles, nothing left
behind when the window is resized. The panel's background and hairline are the nav's `::before`, whose height can
overshoot; the closed panel is `visibility: hidden`, switched after the closing movement. The icon is two spans.
Transitions apply only while the menu is open or closing (`data-moving`, cleared when the nav's closing
transition ends), so a window resized across 40em replays nothing. The fields keep the real input: the sample hides the text and draws a copy letter by letter, which is rejected for
sign-in fields (autofill, selection, mobile keyboards, password managers). Alternative: the samples' spring loop
in React; rejected, since it adds a frame loop and timers for the same curves. An interrupted transition restarts
from the current value without its speed; accepted. The field shake starts with a speed instead of a
displacement, so its token is a `linear()` curve normalised to the spring's farthest swing, with that swing as its
own length token; one keyframe pair uses both. It runs whenever the input starts to match `aria-invalid`, so no
script watches the field.

### D11. Cookie panel in one column

`CookieConsentPanel.module.css` keeps one column at every width; the row layout with its fixed actions column goes.
From 47.5em only the answers change, from the equal-width stack to a wrapping row set to the right. The room the
page keeps free under the panel (`--cookie-panel-room`) is measured again for the new heights.

### D12. The heading wave

`SectionHeading` stays a Server Component and renders its `h2` through a client component of `features/home`, its
only user; its children become a string. At rest that component renders the plain text, so the server's HTML, the
look and the no-JavaScript page are today's. When the heading comes into view (`IntersectionObserver`, half of it)
and motion is allowed, it splits the text into words, which still wrap between each other, and letters, each held
at the width it takes in the rendered plain heading (kerning included) so nothing moves or rewraps, names the `h2` with `aria-label` and hides the letters from assistive
technology. After the wave it renders the plain text again.

The movement is a pure function in the feature's `model/` (the two springs and the bell, advanced by a time step),
driven by one `requestAnimationFrame` loop per running heading that writes each letter's `font-weight` and stops
when the springs rest. D10's CSS transitions do not fit: here every letter's target moves while the swell travels.
Alternative: a `linear()` keyframe per letter with delays; rejected, since each letter's curve differs. The loop
and the observer live in one hook beside the component. Its cleanup, which React also runs when Next hides the page
on Back or Forward and keeps its state, puts the heading back at rest and counts it as waved. The wave starts only
once `document.fonts.ready` has resolved, so letters are held at Literata's widths. Letters are visible characters
(`Intl.Segmenter`, graphemes): the about and closing headings come from the CMS, where a letter may be stored with a
separate accent. Spaces between words stay real text. Literata loads as its variable file (no `weight` list in the
root layout), which carries weights up to 900; the size of the font files is compared before and after.

## Menu flow

```mermaid
sequenceDiagram
    participant R as Reader
    participant M as HeaderMenu (client)
    participant G as Leave guard (document capture)
    participant L as next/link
    R->>M: press menu button
    M-->>R: panel open, aria-expanded=true
    R->>G: click a link in the panel
    alt form has unsaved changes
        G-->>R: leave dialog, click stopped, menu stays open
    else
        G->>L: click passes
        L-->>M: bubbles to the header listener
        M-->>R: menu closed, page navigates
    end
    opt author leaves from the dialog (router.push, sign-out redirect)
        M-->>R: pathname changed, menu closed
    end
```

## Risks / Trade-offs

- Redefining the theme text sizes changes every use at once → the page check covers every route.
- Without JavaScript or before hydration the menu button does nothing below 640 px → the wordmark still links
  home, and the footer keeps its links; accepted.
- An admin's four items may not fit one row near 640 px → verified in a browser with an admin session.
- Existing browser scenarios that click header links at a narrow width need an «open menu» step.

## Migration Plan

UI only; deploy as usual, revert by reverting the merge.

## Open Questions

None.

## Scaffold map

| File | Responsibility | Exports |
| --- | --- | --- |
| src/features/site-header/index.ts | Public API of the feature | SiteHeader |
| src/features/site-header/components/SiteHeader/SiteHeader.tsx | Server wrapper: builds the wordmark and passes the items to the menu | SiteHeader |
| src/features/site-header/components/SiteHeader/SiteHeader.types.ts | Props of the header | SiteHeaderProps |
| src/features/site-header/components/HeaderMenu/HeaderMenu.tsx | Client: header row, navigation, menu button and panel, error slot under the row | HeaderMenu |
| src/features/site-header/components/HeaderMenu/HeaderMenu.types.ts | Props of the menu | HeaderMenuProps |
| src/features/site-header/components/HeaderMenu/use-menu-dismiss.ts | Escape, outside-press and followed-link dismissal | useMenuDismiss, MenuDismissOptions |
| src/features/site-header/components/HeaderMenu/CloseOnPathChange.tsx | Reports pathname changes, under its own Suspense boundary | CloseOnPathChange |
| src/features/site-header/components/HeaderMenu/CloseOnPathChange.types.ts | Props of the pathname watcher | CloseOnPathChangeProps |
| src/features/site-header/model/site-header-messages.ts | UI copy of the header | MENU_BUTTON_LABEL |
| src/shared/lib/header-menu/header-menu-context.ts | What the menu offers a control inside it: close, error slot | HeaderMenuContext, HeaderMenuControls, useHeaderMenu |
