# Page check (task 6.1)

Run on 2026-12-09 against the local stack in Chromium (Playwright), at 320, 640, 1280 and 1440 px in the light and the
dark colour scheme. A script measured sideways scroll, the header's height and rows, the logo file and position, the
display face on `h1`, button label wrapping, third-party requests and console errors; flagged screens were looked at
by eye. The cursor and the network were read on a production build (`npm run build`, `npm run start`); the signed-in
screens on the dev server.

«Pass» means all four widths in both schemes pass.

| Route | Guest | Signed-in author | Admin |
| --- | --- | --- | --- |
| `/` | pass | pass | pass |
| `/authors`, `/authors/[id]`, a poem page | pass | — | — |
| `/about`, `/privacy`, not found | pass | — | — |
| `/login`, `/signup` | pass | — | — |
| `/account`, `/account/author`, `/account/poems` | — | pass | pass |
| `/account/poems/new`, `/account/poems/[id]`, `…/edit`, `…/collections/new` | — | pass | — |
| `/admin`, `/admin/home`, `/admin/violations` | — | — | pass |

Not opened: the new-password page, a collection's own pages (the seed author has no collection), the work board, and
dialogs other than the contact dialog (looked at in the dark scheme at 390 px).

## Results

- **Scroll and layout:** no sideways scroll on any screen. The header is 65 px at 320, 69 px at 640 and 73 px from 896
  px; the admin header stays one row from 640 px. The logo starts on the column's edge.
- **Logo (FR-1):** `logo-light.svg` under the light scheme and `logo-dark.svg` under the dark one, alternative text
  «Поэтический Хаб».
- **Palette and focus (FR-3):** 14 keyboard stops of the home page draw a 2 px ring in the accent colour (or the text
  colour on title links) in both themes; no blue.
- **Type (FR-4):** `h1` and dialog titles use Prata on every screen opened; card titles use Prata.
- **Hover (FR-5, FR-6, NFR-2):** header and footer items (the footer button too) turn accent, get the text-shadow bold
  look and play the sway; the title of a home card turns `#b02a1e` (light) and `#ff705c` (dark). Contrast read from
  pixels: copper at hover (`brightness(0.92)`) 7.2 to 7.5, primary at hover 13.8 to 14.1, `onImage` over the photo 6.1.
- **Cursor (FR-7):** on the production build the computed cursor is `url("/cursor-pen.svg") 2 2, pointer`, unchanged.
- **Network (NFR-5):** no font, image or icon from another host. The only third-party requests are Cloudflare
  Turnstile's, on `/login`, `/signup` and the contact dialog (the captcha, not part of this change).
- **Footer at 320 px:** the links are inline blocks on the column's edge, no scroll.
- **Console:** no errors on any screen.

## Decision

The header is 65 to 73 px tall, set by its 40 px menu button and navigation controls plus the header padding (at 320
px the logo is 32 px high, at 896 px and wider it equals the 40 px controls). The owner decided on 2026-12-09 to
change visual-identity FR-1 to this height instead of keeping the former header's height.

## Not verified here

Firefox in the dark scheme for the logo, the tab icon as it looks in a real tab, a hover-capable device without a fine
pointer, and the card border and lift in the browser (the style test covers the rule).
