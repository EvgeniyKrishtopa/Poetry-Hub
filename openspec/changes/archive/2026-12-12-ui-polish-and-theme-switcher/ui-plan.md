# UI plan: ui-polish-and-theme-switcher

Names come from `docs/design-system.md`. Value sources are boards of the Claude Design canvas listed in
`proposal.md` (## Mockups).

| Screen | States | Components | Value source |
| --- | --- | --- | --- |
| `/` hero | `Loading` (button-sized placeholder); error: profile read fails → «Стать автором»; session unknown → empty place | `HomeHero`, `ButtonLink` (`onImage`, `copper`); new: `HeroAuthorAction`, the second button depends on the visitor | Claude Design `XtHero`: a one-width slot holding the three labels hidden, `onImage` `lg` |
| `/` sections | empty: a section is absent, backgrounds still alternate | `HomeSection`, `SectionHeading`, `HomeFeaturedWorks`, `HomeAbout`, `HomeAuthors`, `HomeLatestWorks`, `HomeJoinCta`, `WorkCard` | Claude Design `XtHome`, `XtHome2`: `background` and `surface` bands; invitation frame `card-bg`, border 38% `accent` over `border`, radius 14 px |
| `/authors` | empty and error unchanged | the directory's name links (`AuthorListContent`) | Claude Design `XtHover`: 6 px, 1.04, 0.2 s, red; focus adds the outline; list `overflow-x: clip` |
| Poem page `/authors/<id>/poems/<poemId>` | `Loading` unchanged; no illustration unchanged | `PoemView` | Claude Design `XtImages`: natural width, centred, max height 80% of the viewport, radius 16 px |
| Add and edit poem forms | offline unchanged (`ConnectionNotice`) | the illustration preview with `ImagePicker` | Claude Design `XtImages2`: `contain` in the 16:9 box on `surface` (cards too) |
| Header, every page | before hydration the icon already matches the theme in effect (CSS from `data-theme`, else the device); pressed after mounting | `SiteHeader` / `HeaderMenu`; new: `ThemeToggle`, an icon button (no existing primitive fits) | Claude Design `XtHeader` for the place and states, shape replaced by the owner (2026-12-11): 40 px square icon button, no text, moon in light and sun in dark, 1 px `border`; hover `accent` border and 8% fill; focus 2 px `accent` outline; own row under a line in the phone menu |
| Cookie panel, every page | saving (slides away); error: `Alert` `danger`, panel returns | `CookieConsentPanel`, `Button`, `Alert`; new: close icon button | Claude Design `XtCookie`: layout and 0.3 s slide; fill `card-bg`, top border, shadow `0 -10px 28px -6px` (owner, 2026-12-11: light, not the mockup's inverted fill); close 40 × 40 round; failure `Alert`; both answers plain `primary` |
| Captcha forms | unchanged; the failure `Alert` keeps its place | `TurnstileField`: theme, its box centred, compact size under 300 px | described (FR-8, FR-12) |
| Browser tab, every page | follows the device setting only | `src/app/icon.svg` | described (FR-13): colours of `public/logo-dark.svg` on a dark disc |

## Coverage

FR-1 to FR-14 each land on a row. NFR-1, NFR-2, NFR-4 and NFR-5 show on the hover, cookie panel and header
rows. NFR-3 (prerendering) has no visible outcome.
