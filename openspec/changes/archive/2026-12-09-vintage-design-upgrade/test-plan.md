# Test plan

Identifiers carry their capability, because the delta specs reuse numbers (design D8). Levels: a style rule read
from a stylesheet is unit; a rendered component or layout is integration; anything that needs a real browser
(painting, pointer, network, widths) is end-to-end.

| Requirement — criterion | Tests | Level |
| --- | --- | --- |
| visual-identity FR-1 — logo opens home, named «Поэтический Хаб» | header renders a link to `/` with that accessible name holding the logo image (light file, dark file in a `prefers-color-scheme: dark` source) | integration |
| visual-identity FR-1 — 320 px: one row, no sideways scroll | page check at 320 px | end-to-end |
| visual-identity FR-2 — logo mark icon, title ends «\| Поэтический Хаб» | icon files exist; title template test unchanged | unit |
| visual-identity FR-2 — the tab shows the icon | page check of the tab | end-to-end |
| visual-identity FR-3 — nothing purple or blue | hue limit over every colour token of both themes | unit |
| visual-identity FR-3 — focus rings not blue | base focus rule uses the accent token; keyboard pass in the browser | end-to-end |
| visual-identity FR-4 — poem page: display face on the title, text face on stanzas | poem view carries the display-face class on its `h1` and not on stanzas; font tokens resolve to the declared faces | integration |
| visual-identity FR-4 — home: banner and section headings in the display face | base heading rule; the two heading modules set no own family | unit |
| visual-identity FR-4 — collection titles and author names in the display face; breadcrumbs, admin and small author names not | render the title surfaces and the excluded ones | integration |
| visual-identity NFR-1 — no raw colour or family name in component styles | scan of component styles with the listed exemptions | unit |
| visual-identity NFR-2 — every pair meets its threshold in both themes | token contrast test with the new pairs | unit |
| visual-identity NFR-2 — hover states keep contrast | browser check of darkened and tinted states | end-to-end |
| visual-identity NFR-5 — no font or image from another host | network check on a cold load | end-to-end |
| interaction-styling FR-5 — card hover: title red, author name muted in the text face | card markup: hover class on the title only | integration |
| interaction-styling FR-5 — keyboard focus: title red, ring visible | title links carry the focus-visible pair; work board module rule | integration |
| interaction-styling FR-5 — every listed surface | each surface renders the title hover class | integration |
| interaction-styling FR-6 — header item sways, changes colour, looks bolder | header stylesheet: rules under the hover media query; browser hover | unit |
| interaction-styling FR-6 — footer button reacts like the links; dialog buttons and disabled items do not; taps do nothing | footer stylesheet selectors (child, enabled, hover media) | unit |
| interaction-styling FR-7 — pen over a link | cursor rule inside the fine-pointer query in the base layer; browser check | unit |
| interaction-styling FR-7 — no pen on a disabled button | rule selects enabled buttons only; overriding pointer classes gone | unit |
| interaction-styling FR-7 — grab hand on a drag handle | work board check in the browser | end-to-end |
| interaction-styling FR-8 — primary shifts toward copper; danger fills red | button stylesheet: hover rules with a transition | unit |
| interaction-styling FR-8 — `outline` on edit actions and Google sign-in | render each | integration |
| interaction-styling FR-8 — transparent button tints | `ghost`, `outline` and `onImage` hover tint with a transition | unit |
| interaction-styling FR-8 — sizes, one line, 40 px, disabled kept | existing button tests stay green | integration |
| interaction-styling FR-9 — banner: copper on «Читать произведения», `onImage` on «Стать автором» | hero render | integration |
| interaction-styling FR-9 — closing invitation, sign-up, new poem, new collection are copper | render each | integration |
| interaction-styling FR-9 — sign-in submit is primary | sign-in form render | integration |
| interaction-styling NFR-3 — no movement under reduced motion, colour and weight still change | sway only under the no-preference query | unit |
| interaction-styling NFR-4 — neighbours keep their positions | no hover rule changes weight, size, margin or padding | unit |
| interaction-styling FR-10 — card border turns copper and rises, neighbours stay; heading rule | card and heading stylesheet rules | unit |
| interaction-styling FR-6 — keyboard focus: colour, bolder look and sway | header and footer focus rules | unit |
| interaction-styling FR-10 — keyboard focus accents the card; no rise under reduced motion; no rule on the closing invitation | card and heading stylesheet rules | unit |
| visual-identity FR-1 — header height about 65 px at 320 px to 73 px from 896 px, set by the 40 px controls, mark on the column edge | page check | end-to-end |
| home-sections NFR-4 — no raw colour; headings in the display face | home style test | unit |
| author-poems FR-1 — list content, order, empty and unavailable states unchanged | existing author page tests stay green | integration |
| author-poems FR-1 — title links red on hover, same spacing | title list carries the hover class | integration |
| site-header FR-1 — wide screen: one row at full size | page check at 1440 px | end-to-end |
| site-header FR-1 — 640 px admin: one row, smaller, none wrapped | page check with an admin session | end-to-end |
| site-header FR-1 — 320 px: logo and menu button on one row | page check at 320 px | end-to-end |
| site-header FR-5 — menu opens, closes and respects reduced motion as before | existing header menu tests stay green | integration |
