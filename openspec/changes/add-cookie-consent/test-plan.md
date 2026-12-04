# Test Plan

One row per acceptance criterion (spec scenario). IDs are `cookie-consent` unless marked.

| Requirement | Tests | Level |
| --- | --- | --- |
| FR-1 First visit | Panel renders its heading, text, privacy link and two `primary` buttons without an answer; nothing writes a cookie on render | integration |
| FR-1 First visit (running app) | `/` with no cookie shows the panel and sets no `cookie_consent` | end-to-end |
| FR-1 Phone height | At 390×844 the panel is at most 422 px tall | end-to-end |
| FR-1 Page stays usable | Following the privacy link keeps the panel; page end and footer scroll fully above it | end-to-end |
| FR-2 Accept all | Save with "all" stores an answer allowing analytics | integration |
| FR-2 Accept all (running app) | Panel disappears without a reload and stays hidden after one | end-to-end |
| FR-2 Necessary only | Save with "necessary" stores a refusal; sign-in then succeeds with no panel | end-to-end |
| FR-2 Typed input survives | Text typed on `/login` is still there after answering | end-to-end |
| FR-2 Panel not opened from settings | A first-visit answer calls no focus on any control | integration |
| FR-2 Panel not opened from settings (scroll) | Scroll position is unchanged after answering mid-page | end-to-end |
| FR-2 Return after focusing the shown panel | Settings button focuses the shown panel; the answer returns focus to the button | integration |
| FR-2 Browser restart | The saved cookie carries a 180-day lifetime, not a session lifetime | unit |
| FR-3 Junk value | The parse treats `abc` as no answer and the panel renders | unit |
| FR-3 Malformed or extra field | `decidedAt` of `x`, and one extra key, are both no answer | unit |
| FR-3 Older version | A well-formed answer with another version is no answer | unit |
| FR-4 Withdraw and answer again | Reset removes the cookie; the panel reappears focused; refusing stores it and returns focus to the button | end-to-end |
| FR-4 Panel already on screen, offline | With the panel present the button only focuses it, calls no action, shows no alert | integration |
| FR-5 No connection | A rejected save keeps the panel, shows the alert, re-enables both buttons, reports through the rejected-call reporter | integration |
| FR-5 Failed reset | A rejected reset shows the alert next to the footer button and re-enables it | integration |
| FR-5 While a request runs | Buttons are disabled during save and reset; the footer button is dimmed | integration |
| FR-5 Retry | The alert is removed when a retry starts and returns only on another failure; `serverError` and `validationErrors` also show it | integration |
| NFR-1 Attributes and content | The dal writes `HttpOnly`, `SameSite=Lax`, `Path=/`, `Secure` only in production, 180 days; the value holds exactly the three fields | unit |
| NFR-1 Unknown choice | The save action with another choice returns validation errors and writes no cookie | integration |
| NFR-2 Network on first visit | Opening `/` and accepting requests no analytics host and adds only `cookie_consent` | end-to-end |
| NFR-3 Build | `npm run build` without env variables succeeds; `/`, `/privacy`, `/about` are not `ƒ` | integration |
| site-footer FR-3 Links, order, and targets | Two links, then the contact button, then «Настройки cookie», same link class; nothing links to `/contact` | integration |
| site-footer FR-3 Items on a phone | At 390 px the four items stand one under another, left-aligned | end-to-end |
| site-footer FR-3 Following the about link | `/about` shows its title with status 200 | end-to-end |
| site-footer FR-3 Following the privacy policy link | `/privacy` shows its title with status 200 | end-to-end |
