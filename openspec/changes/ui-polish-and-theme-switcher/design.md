# Design: ui-polish-and-theme-switcher

## Context

Eight independent fixes from the owner. Two carry architecture: a session-dependent button inside a cached
home page, and a theme choice on a prerendered site. The rest are styling.

## Goals / Non-Goals

Goals: the requirements of the proposal with no new dependency, no database change and no new server code
beyond one server component.

Non-goals: theme sync between tabs or devices; a shared "hover grow" primitive; exit animations as a
general mechanism.

## Decisions

### D1. The hero button is a slot passed into the cached sections

`HomeSections` stays `"use cache"` and takes `authorAction: ReactNode`, which it hands to `HomeHero`; `home`
reads no session and gains no import (home-sections NFR-1, and the feature's boundary test). The button lives in `features/authors`
(`HeroAuthorAction`, like `AuthorOwnerLink`), which already imports `auth` and owns `getOwnPublicAuthor`:
its `public` / `not-public` answer is exactly the FR-1 rule. It is its own Suspense boundary, and the route
passes it into the slot. `NEW_POEM_PATH` moves to `shared/config/account-paths.ts`, next to
`POEM_MANAGEMENT_PATH`, so `authors` never imports `poem-management`.

The slot has one fixed width for all three labels. The loading fallback and the unknown-session case render
an invisible placeholder of that size, so the first button never moves. The link inside keeps its label's width.

Rejected: the component in `features/home` (breaks its boundary test and "home reads no session"); reading
the session inside the cache scope; a client hero that asks for the session.

### D2. Theme: `data-theme` on `<html>`, set before paint by an inline script

The attribute name, the `light` / `dark` set and a `readDocumentTheme()` guard live in
`shared/config/theme.ts`, read by both consumers. A new `features/theme` holds the storage key, the inline
script (built from those constants) and the header control. The root layout renders the script in `<head>` with `suppressHydrationWarning` on `<html>`.
The script reads `localStorage`, accepts only `light` or `dark`, and sets `data-theme`; «Как на устройстве»
removes the attribute and the stored value. The control is a native `<select>` in a client component: three
choices, keyboard and screen reader support for free, fits the phone menu.

The current CSP has no `script-src`, so the inline script needs no nonce (ADR 0023). A future `script-src`
must hash it.

Rejected: a cookie read on the server (makes the whole root layout request-bound, against NFR-3);
`next-themes` (a dependency for about 30 lines); Zustand's `persist` middleware (it wraps the value in JSON
that the head script would have to parse).

A Zustand store in `features/theme` holds the current choice and is the control's source (owner,
2026-12-11, replacing the earlier plan to read the attribute only). One action updates the store, sets or
removes `data-theme` and writes or removes the stored plain word. The server and the first client render show
«Как на устройстве»; after mounting, the control syncs the store from `data-theme`, never from storage, so
the shown choice stays right when storage is refused.

### D3. Tokens use `light-dark()`

Each colour token is declared once as `light-dark(<light>, <dark>)`. `:root` keeps
`color-scheme: light dark`; `[data-theme="light"]` and `[data-theme="dark"]` narrow it. The
`prefers-color-scheme` block goes away, and the contrast test parses the pairs instead.

Rejected: repeating the dark block under both a media query and `[data-theme="dark"]` (two copies of every
dark token). Fallback if the build's CSS lowering breaks `light-dark()`: take the rejected option; task 1.1
checks this first on a production build.

### D4. The logo is two images, the theme hides one

Both are `loading="lazy"`, so a browser fetches only the displayed one. CSS in `SiteHeader.module.css`
shows one by `data-theme`, else by `prefers-color-scheme`. Replaces the `<picture>` source.

### D5. Turnstile takes the effective choice at render time

`TurnstileField` passes `readDocumentTheme()` (D2) or `auto`. A widget already on screen
keeps its theme until it is rendered again; accepted. `shared/` never imports the feature.

The widget size (FR-12) is chosen the same way, at render time: the block is `max-w-full` up to 300 px, so
its own `clientWidth` is the room the column gives it. Under 300 px the widget is `compact` and the block takes the
compact box (150 × 140 px); both boxes are centred with `mx-auto`. A width of 0 (not laid out) keeps `normal`. A widget
already on screen keeps its size, as with the theme. The contact dialog mounts the field only while it is open, so its
measure is real.

The tab icon (FR-13) carries both colour sets in one SVG: classes with the light colours, and a
`prefers-color-scheme: dark` block that swaps them for the dark logo's. A browser or the `.ico` fallback that
ignores the media query in an icon shows the light set.

### D6. The cookie panel leaves as the save starts

The leaving style derives from the pending flag the panel already has (`saving`): CSS slides it down while
the action runs. No second flag. Success: the server
re-render removes the panel, as today. Failure: pending ends, the panel slides back with the alert.
Entry uses `@starting-style`. No store.

A save faster than the slide would remove the panel mid-movement (owner, 2026-12-11: it vanished abruptly). So the
save runs at once, together with a pause of the panel's own computed `transition-duration`, and the transition
ends only when both are done. The pause is read from the element, so the 0.3 s lives in the CSS alone and
reduced motion (no transition, 0 s) adds no wait. A failed save returns the panel after the same pause.

The panel is `position: fixed` at the bottom, not `sticky` in the flow (owner, 2026-12-11: in the flow it pushed the
footer up on a short page). While it is on screen the page keeps the existing scroll room (`--cookie-panel-room`)
as scroll length under `body` (an absolutely placed `::after` block, not padding, which would lift the footer), so
the end of the content and the footer still scroll fully above it. A short page therefore scrolls by that room
while the panel is shown. A fixed
element's transform adds no scrollable area, which also settles the extra-scroll worry of the group 5 review.

Rejected: React `<ViewTransition>` (experimental surface for one panel); waiting for `transitionend`
before saving (delays the save and needs a reduced-motion special case).

The close button calls the same handler as «Только необходимые». The panel is light (owner,
2026-12-11, replacing the mockup's inverted look): `--card-bg` as its fill, the page text colour, a top border
and a shadow, so no new token and no override of the shared button, link or focus colours. Both answers are the
plain `primary` button. The mockup's saving state (a spinner on the staying panel) is not
built: the owner chose the immediate slide (2026-12-11).

### D7. Section backgrounds alternate by position, in CSS

`HomeSection` loses its `tone` prop; a rule on the sections' position among their `section` siblings
(`nth-of-type`; the hero counts as the first, so the one after it is plain) paints every second one. Absent sections leave no element, and the streamed invitation is a sibling too, so the
rule holds in every combination with no logic. The invitation's inner frame takes a fill that differs from
both bands.

Rejected: computing tones in `HomeSections` (it cannot know whether the streamed invitation will render,
and every section's emptiness rule would be duplicated).

### D8. Pictures and hover

Poem page and form preview: `width: auto`, `max-width: 100%`, `height: auto`, `max-height: 80vh`, set against the
left edge with `align-self: flex-start` (the same line as the text), `object-fit: contain`, so the frame takes the picture's own ratio and no band is left beside a
tall one; `aspect-ratio: auto 16 / 9` holds room before the file arrives. Cards: the cover is `width: 100%`, `height: auto` at the picture's own ratio (`auto 16 / 9` until it
loads); a card with no picture keeps the 16:9 placeholder box, and cards stretch to one row height. Hover: `transform` only (`translateX` 6 px plus `scale` 1.04, 0.2 s, origin left) on an inline-block link,
under `prefers-reduced-motion: no-preference`; `:hover` also inside `(hover: hover)`, `:focus-visible` outside
it. The latest list and the directory list take `overflow-x: clip`, as in the mockup, so a grown title never
makes the page scroll sideways. Written in each feature's own CSS Module.

## Sequence: home page

```mermaid
sequenceDiagram
  participant B as Browser
  participant S as Home route
  participant C as Cached sections
  participant A as HeroAuthorAction
  participant D as Supabase
  B->>S: GET /
  S->>C: render with the action slot
  C-->>B: shell with button-sized placeholder
  S->>A: render (outside the cache)
  A->>D: session claims
  alt signed out
    D-->>A: no session
    A-->>B: «Стать участником», no profile read
  else session unknown
    D-->>A: failure (reported by getSessionState)
    A-->>B: invisible placeholder stays
  else signed in
    A->>D: own profile
    alt public
      A-->>B: «Добавить стихи»
    else not public or none
      A-->>B: «Стать автором»
    else read fails
      D-->>A: failure (reported via toProfileFailure)
      A-->>B: «Стать автором»
    end
  end
```

## Sequence: theme

```mermaid
sequenceDiagram
  participant B as Browser
  participant H as Head script
  participant T as Theme control
  participant Z as Theme store
  participant L as localStorage
  B->>H: parse document
  H->>L: read choice
  alt stored light or dark
    H->>B: set data-theme before paint
  else none, unknown value or storage throws
    H->>B: leave the device theme
  end
  T->>Z: sync from data-theme after mounting
  T->>Z: choose
  Z->>B: set or remove data-theme
  Z->>L: write or remove choice
  alt storage throws
    L-->>Z: error swallowed, theme holds until reload
  end
```

## Sequence: cookie panel

```mermaid
sequenceDiagram
  participant V as Visitor
  participant P as Panel (browser)
  participant A as Consent action (server)
  V->>P: answer or close
  P->>P: pending, slide down
  P->>A: save
  alt saved
    A-->>P: cookie set, re-render without the panel
  else not ok or call rejected
    A-->>P: failure (rejection reported)
    P->>P: pending ends, slide back with alert
  end
  V->>A: «Настройки cookie»
  A-->>P: cookie removed, re-render with the panel
  P->>P: slide up, take focus
```

## Risks / Trade-offs

- [`light-dark()` lowered or unsupported] → check on a production build first (D3 fallback).
- [A second session-dependent hole on `/`] → one memoized session read per request, shared with the header.
- [`next build` marks `/` dynamic] → the boundary sits outside the cache scope; a build task checks it.
- [The panel is off screen while a slow save runs] → it returns with the alert on failure; no data is lost.
- [Position-based backgrounds break if a non-section `section` is added to `main`] → covered by a style test.

## Scaffold map

| File | Responsibility | Exports |
| --- | --- | --- |
| src/shared/config/theme.ts | theme attribute and values, shared by both readers | `THEME_ATTRIBUTE`, `THEME`, `Theme`, `readDocumentTheme` |
| src/features/theme/index.ts | public API of the feature | `ThemeScript`, `ThemeSelect` |
| src/features/theme/model/theme.constants.ts | storage key and the three choices | `THEME_STORAGE_KEY`, `THEME_CHOICE`, `ThemeChoice` |
| src/features/theme/model/theme-messages.ts | control copy | `THEME_CONTROL_LABEL`, `THEME_CHOICE_LABELS` |
| src/features/theme/model/theme-ui.store.ts | current choice; writes attribute and storage | `useThemeStore`, `ThemeState` |
| src/features/theme/model/build-theme-init-script.ts | source of the pre-paint script | `buildThemeInitScript` |
| src/features/theme/components/ThemeScript/ThemeScript.tsx | the script in `<head>` | `ThemeScript` |
| src/features/theme/components/ThemeSelect/ThemeSelect.tsx | header control | `ThemeSelect` |
| src/features/authors/components/HeroAuthorAction/HeroAuthorAction.tsx | Suspense boundary of the hero button | `HeroAuthorAction` |
| src/features/authors/components/HeroAuthorAction/HeroAuthorActionContent.tsx | session and profile read | `HeroAuthorActionContent` |
| src/features/authors/components/HeroAuthorActionView/HeroAuthorActionView.tsx | one-width slot with the chosen button | `HeroAuthorActionView` |
| src/features/authors/components/HeroAuthorActionView/HeroAuthorActionView.types.ts | which button to show | `HeroAction`, `HeroAuthorActionViewProps` |
| src/features/home/components/HomeSections/HomeSections.types.ts | the slot the route fills | `HomeSectionsProps` |
| src/features/home/components/HomeSections/HomeSections.tsx | hands the slot to the hero | `HomeSections` |
| src/features/home/components/HomeHero/HomeHero.types.ts | the slot in the hero | `HomeHeroProps` |
