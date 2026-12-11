# Test plan: ui-polish-and-theme-switcher

| Requirement | Test | Level |
|---|---|---|
| author-poems: FR-4 — Full poem | existing test, stays green | integration |
| author-poems: FR-4 — No illustration | existing test, stays green | integration |
| author-poems: FR-4 — No genre | existing test, stays green | integration |
| author-poems: FR-4 — Genre renamed | existing test, stays green | integration |
| author-poems: FR-4 — Epigraph, separator, and indent | existing test, stays green | integration |
| author-poems: FR-4 — Markdown is rendered | existing test, stays green | integration |
| author-poems: FR-4 — Markup is not interpreted | existing test, stays green | integration |
| author-poems: FR-4 — Date does not depend on the server's time zone | existing test, stays green | integration |
| author-poems: FR-4 — Portrait illustration | browser check: whole picture, at most 80% of the viewport; style test for contain and max height | end-to-end |
| cookie-consent: ui-polish-and-theme-switcher FR-4 — Answer | panel test: leaving style while the save is pending | integration |
| cookie-consent: ui-polish-and-theme-switcher FR-4 — Fast save | `waitForSlide` unit test; panel test: a fast save keeps the panel busy for the slide's length | integration |
| cookie-consent: ui-polish-and-theme-switcher FR-4 — Reopened from settings | browser check: panel slides up and takes focus | end-to-end |
| cookie-consent: ui-polish-and-theme-switcher FR-4 — Save fails | panel test: rejected save returns the panel with the alert | integration |
| cookie-consent: ui-polish-and-theme-switcher FR-4 — Reduced motion | style test: transitions only without reduced motion | unit |
| cookie-consent: ui-polish-and-theme-switcher FR-5 — Close | panel test: close calls the save with the necessary-only choice | integration |
| cookie-consent: ui-polish-and-theme-switcher FR-5 — Keyboard | panel test: tab order and Enter on the close button | integration |
| cookie-consent: ui-polish-and-theme-switcher FR-5 — Smallest phone | browser check at 320 px | end-to-end |
| cookie-consent: ui-polish-and-theme-switcher FR-6 — Over a section band | browser check in both themes; style test of the card fill, border and shadow; existing contrast pairs of text, accent and muted on `card-bg` | end-to-end |
| cookie-consent: ui-polish-and-theme-switcher FR-14 — On the privacy page | panel test: no privacy link when the path is `/privacy`, link elsewhere | integration |
| cookie-consent: ui-polish-and-theme-switcher FR-14 — Panel appears without moving the page | browser check: scroll position unchanged after «Настройки cookie» | end-to-end |
| cookie-consent: ui-polish-and-theme-switcher FR-14 — Footer stays put | style test: `position: fixed` and the scroll room that takes no layout room; browser check on a short page | end-to-end |
| cookie-consent: FR-5 — No connection | panel test: failure shows the alert and re-enables all three buttons | integration |
| cookie-consent: FR-5 — Failed reset | existing test, stays green | integration |
| cookie-consent: FR-5 — While a request runs | existing test, stays green | integration |
| cookie-consent: FR-5 — Retry | existing test, stays green | integration |
| home-banner: FR-B5 — CMS unavailable | home sections test: fallback copy, first button and the action slot | integration |
| home-sections: FR-1 — Hero with the CMS greeting | existing test, stays green | integration |
| home-sections: FR-1 — Hero when the CMS is unavailable | home sections test: fallback copy and both buttons | integration |
| home-sections: FR-1 — Guest button | HeroAuthorAction test: signed out | integration |
| home-sections: FR-1 — Signed in without a public profile | HeroAuthorAction test: no profile and unnamed profile | integration |
| home-sections: FR-1 — Public author | HeroAuthorAction test: public profile | integration |
| home-sections: FR-1 — Profile read fails | HeroAuthorAction test: failed read | integration |
| home-sections: FR-1 — Session unknown | HeroAuthorAction test: unknown session renders the placeholder only | integration |
| home-sections: FR-2 — Four chosen poems | existing test, stays green | integration |
| home-sections: FR-2 — Nothing chosen | existing test, stays green | integration |
| home-sections: FR-2 — Fewer than four chosen | existing test, stays green | integration |
| home-sections: FR-2 — Tall illustration | card style test for contain; browser check | end-to-end |
| home-sections: NFR-1 — Same cached sections for a signed-in reader | boundary test: home reads no session; build keeps / prerendered | integration |
| home-sections: ui-polish-and-theme-switcher FR-11 — All sections | style test of the position rule over a rendered full page | integration |
| home-sections: ui-polish-and-theme-switcher FR-11 — Authors absent | style test over a render without authors | integration |
| home-sections: ui-polish-and-theme-switcher FR-11 — Latest and featured absent | style test over a render without poems | integration |
| interaction-styling: ui-polish-and-theme-switcher FR-2 — Hover | style test: transform inside the hover query | unit |
| interaction-styling: ui-polish-and-theme-switcher FR-2 — Keyboard focus | style test: focus-visible transform outside the hover query | unit |
| interaction-styling: ui-polish-and-theme-switcher FR-2 — Long title on a phone width | browser check at 320 px: no sideways scroll | end-to-end |
| interaction-styling: ui-polish-and-theme-switcher FR-2 — Reduced motion | style test: transform only without reduced motion | unit |
| interaction-styling: ui-polish-and-theme-switcher FR-3 — Hover a name | style test for the directory link; browser check | unit |
| interaction-styling: FR-8 — Hover | existing style test or browser check, stays green | end-to-end |
| interaction-styling: FR-8 — Danger | existing style test or browser check, stays green | end-to-end |
| interaction-styling: FR-8 — Transparent button | browser check of the hover tint | end-to-end |
| interaction-styling: FR-9 — Home banner | hero and HeroAuthorAction tests: button variants | integration |
| interaction-styling: FR-9 — Ordinary action | existing test, stays green | integration |
| layout-consistency: ui-polish-and-theme-switcher FR-12 — Sign-in form on a wide screen | TurnstileField test: the box is centred, normal size; browser check at 1440 px | end-to-end |
| layout-consistency: ui-polish-and-theme-switcher FR-12 — Smallest phone | TurnstileField test: a column under 300 px renders the compact size; browser check of `/signup` at 320 px | end-to-end |
| layout-consistency: ui-polish-and-theme-switcher FR-12 — Contact dialog on a small phone | browser check of the dialog at 320 px: centred, no sideways scroll | end-to-end |
| layout-consistency: FR-5 — Equal cookie answers on a phone | existing style test or browser check, stays green | end-to-end |
| layout-consistency: FR-5 — Sign-in form | existing style test or browser check, stays green | end-to-end |
| layout-consistency: FR-5 — Phone | browser check at 390 px | end-to-end |
| layout-consistency: FR-5 — Stacked dialog actions | existing style test or browser check, stays green | end-to-end |
| layout-consistency: FR-10 — Wide panel | existing style test or browser check, stays green | end-to-end |
| layout-consistency: FR-10 — Narrow panel | existing style test or browser check, stays green | end-to-end |
| poem-management: ui-polish-and-theme-switcher FR-7 — Portrait picture | form preview test for the classes; browser check | end-to-end |
| theme-selection: FR-8 — Press on a light device | toggle test: sets `data-theme="dark"`, writes `dark`, `aria-pressed`; style test: the sun shows under `data-theme="dark"`; browser check | end-to-end |
| theme-selection: FR-8 — Press again | toggle test: second press sets `light`; a device change after a press changes neither the page theme nor `aria-pressed`; a press on a dark device with no stored choice sets `light`; browser check with emulated scheme | integration |
| theme-selection: FR-8 — Device change before any press | hook test: a media query change re-reads the theme in effect while no attribute is set, and the listener is gone after unmount; style test: icon by `prefers-color-scheme`; browser check with emulated scheme | integration |
| theme-selection: FR-8 — Keyboard and name | toggle test: accessible name «Тёмная тема», pressed state, Enter and Space | integration |
| theme-selection: FR-8 — Captcha follows the press | TurnstileField test: widget theme from the attribute | integration |
| theme-selection: FR-8 — Narrowest wide row | browser check at 640 px as an admin | end-to-end |
| theme-selection: FR-8 — Phone width | browser check at 320 px | end-to-end |
| theme-selection: FR-9 — Reload without a flash | head script test; browser check on a production build | end-to-end |
| theme-selection: FR-9 — Junk value | head script and guard tests: unknown value ignored | unit |
| theme-selection: FR-9 — Storage refused | toggle and script tests with throwing storage | unit |
| theme-selection: FR-9 — Static pages stay static | production build route table | integration |
| theme-selection: NFR-4 — Contrast check | token contrast test over light-dark pairs | unit |
| visual-identity: FR-2 — Tab of an inner page | existing tests, stay green | integration |
| visual-identity: FR-2 — Dark device | brand asset test: the dark colour set under the media query; browser check with a dark device | end-to-end |
| visual-identity: FR-2 — Light device | brand asset test: the light colours stay the default; browser check | end-to-end |
| visual-identity: FR-1 — Logo links home | existing test, stays green | integration |
| visual-identity: FR-1 — Smallest phone | existing style test or browser check, stays green | end-to-end |
| visual-identity: FR-1 — Logo follows the chosen theme | header test: both images; style test of the theme selectors; browser check | end-to-end |
