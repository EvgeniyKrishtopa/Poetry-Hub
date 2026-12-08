# Test plan

One row per acceptance criterion (scenario). Anything that depends on real layout (widths, edges, sizes,
wrapping) is end-to-end: the unit test environment has no layout.

| Requirement | Tests | Level |
| --- | --- | --- |
| author-poems FR-7 — Plain stanzas | poem style rules keep the poem upright; browser check of a poem page reads a non-italic stanza | end-to-end |
| author-poems FR-7 — Emphasis | on a poem page «вечер» computes italic and «тихий» upright | end-to-end |
| author-poems FR-7 — Preview | the add form's «Просмотр» computes the same styles | end-to-end |
| author-poems FR-7 — Emphasis in the epigraph | in an epigraph «тихий» computes italic and «вечер» upright | end-to-end |
| layout-consistency FR-5 — Sign-in form | at 1440 px both `/login` buttons are narrower than the form | end-to-end |
| layout-consistency FR-5 — Phone | at 390 px the hero and cookie buttons are each narrower than their column | end-to-end |
| layout-consistency FR-5 — Equal cookie answers on a phone | a test reads the panel's stylesheet for the one-column grid; at 390 px both answers measure the same width and start at the heading's left edge | unit, end-to-end |
| cookie-consent FR-5 — No connection | after a failed save the alert precedes the panel's heading and both buttons are enabled | integration |
| layout-consistency FR-5 — Stacked dialog actions | at 390 px the sign-out dialog's buttons are label-wide and every line ends at the right content edge | end-to-end |
| layout-consistency FR-6 — Sign-in page | at 1440 px wordmark, trail and first footer item share the left x position; the form block, its buttons and the texts under them are centred on the page | end-to-end |
| layout-consistency FR-6 — Home page | at 1440 px left and right edges of header, sections, cards and footer match | end-to-end |
| layout-consistency FR-6 — Borderless button | at 390 px the text of «Подробнее о проекте» starts at its heading's x | end-to-end |
| layout-consistency FR-6 — Header's right edge | signed in at 1440 px the text of «Выйти» ends at the column's right edge | end-to-end |
| layout-consistency FR-6 — Stacked actions on a phone | component tests find the stacked-row and stacked-edge classes; a stylesheet test finds both under 50em; browser check at 390 px | unit, integration, end-to-end |
| layout-consistency FR-6 — Actions on a wide screen | at 896 px the account links share one row | end-to-end |
| layout-consistency FR-6 — Home curation row | a component test finds the row's pull and the end edge; browser check at 390 px | integration, end-to-end |
| layout-consistency FR-6 — Home cards | at 1440 px both grids show two cards per row spanning the column | end-to-end |
| layout-consistency FR-6 — Invitation on a narrow screen | a component test finds the bleed classes; browser check of the frame's edges at 320 and 768 px | integration, end-to-end |
| layout-consistency FR-6 — Invitation on a wide screen | at 1440 px the frame spans the column inside its side padding | end-to-end |
| layout-consistency FR-8 — Heading on a phone | heading size and side padding at 320 px are the listed minimums and below the 896 px values | end-to-end |
| layout-consistency FR-8 — Button on a phone | at 320 px the hero button is smaller than at 896 px, at least 40 px tall, one line | end-to-end |
| layout-consistency FR-8 — Inputs | at 320 px the `/login` fields compute at least 16 px | end-to-end |
| layout-consistency FR-8 — Desktop | at 1440 px heading and large button font sizes equal the pre-change values; regular buttons are 14 px | end-to-end |
| layout-consistency FR-8 — Home headings | hero title and section headings grow across 320, 768 and 1024 px | end-to-end |
| layout-consistency FR-9 — Page check | the route table in the change folder: every route, role and width, with a pass or a recorded finding | end-to-end |
| layout-consistency FR-10 — Wide panel | a stylesheet test finds one column at every width and the right-aligned wrapping row from 47.5em; at 1440 px the text spans the column and both answers stand in one row under the link, ending at its right edge | unit, end-to-end |
| layout-consistency FR-10 — Narrow panel | at 390 px the answers stand under the link, one above the other, equal widths; at 32 px default text and 1440 px they stay stacked | end-to-end |
| layout-consistency NFR-2 — Token source | a test reads `globals.css` for the token values and floors and finds no repeated fluid value in page containers | unit |
| poem-management edit-poem NFR-4 — Dialog focus | guard test: a blocked link gets focus before the prompt, and has it again after «Продолжить редактирование», also when the click did not focus it | integration |
| poem-management edit-poem NFR-4 — Sign-out dialog focus | existing sign-out dialog focus tests stay green | integration |
| poem-management edit-poem NFR-4 — Save failed while the dialog was open | existing failed-save focus test stays green | integration |
| site-header FR-1 — Wide screen | at 1440 px wordmark and navigation share one row at 18 and 14 px | end-to-end |
| site-header FR-1 — Narrower row | admin at 640 px: one row, nothing wrapped, type between 13 and 14 px, all items equal | end-to-end |
| site-header FR-1 — Smallest phone | at 320 px wordmark and «Меню» share a row; no horizontal scroll | end-to-end |
| site-header FR-2 — Closed by default | at 390 px «Меню» is collapsed and no nav item is visible or tabbable | end-to-end |
| site-header FR-2 — Open | signed in at 390 px the three items show one per line, rows at least 44 px, 16 px type | end-to-end |
| site-header FR-2 — Wide screen | at 1024 px the navigation shows and no «Меню» button | end-to-end |
| site-header FR-3 — Escape | Escape closes the open menu and focuses «Меню»; Escape from outside the header does not | integration |
| site-header FR-3 — Second press | a second press closes the menu | integration |
| site-header FR-3 — Back | browser Back shows the previous page with the menu closed | end-to-end |
| site-header FR-3 — Leaving from the dialog | a pathname change after «Выйти без сохранения» closes the menu | integration |
| site-header FR-3 — Following a link | a followed menu link closes the menu | integration |
| site-header FR-3 — Press outside | a press on page content closes the menu | integration |
| site-header FR-3 — Wordmark | following the wordmark opens `/` with the menu closed | end-to-end |
| site-header FR-3 — Escape in a dialog | Escape inside an open dialog leaves the menu open | integration |
| site-header FR-3 — Sign-out succeeds | after an explicit success the menu closes and «Меню» has focus | integration |
| site-header FR-3 — Sign-out fails | after a failure the menu stays open and the alert under the header row survives closing it | integration |
| site-header FR-4 — Blocked link | on a changed edit form the blocked menu link keeps the menu open and regains focus | integration |
| site-header FR-4 — Stay instead of signing out | no sign-out request, menu open, «Выйти» focused | integration |
| site-header FR-5 — Opening | a test recomputes the spring tokens; a stylesheet test finds the panel, item and bar transitions and their delays; browser check at 390 px | unit, end-to-end |
| site-header FR-5 — Closed after moving | at 390 px after closing no nav item is visible or tabbable | end-to-end |
| site-header FR-5 — Reduced motion | a stylesheet test finds transitions removed under reduced motion; browser check with it emulated | unit, end-to-end |
| form-motion FR-1 — Focus | a stylesheet test finds the label lift on focus for email and password fields only; browser check of `/login` | unit, end-to-end |
| form-motion FR-1 — Error | a component test finds the moving class on an invalid email or password input; browser check of a failed submit | integration, end-to-end |
| form-motion FR-1 — Contact form | a component test finds the moving classes on the name and message fields; browser check of the contact dialog | integration, end-to-end |
| form-motion FR-1 — Other fields | a component test finds no moving class on a text field | integration |
| form-motion NFR-1 — Reduced motion | a stylesheet test finds the movement removed under reduced motion | unit |
| site-header NFR-1 — Build | `npm run build` succeeds with unchanged route rendering modes; a component test finds one `nav` | integration |
| site-footer FR-3 — Links, order, and targets | existing footer component test stays green | integration |
| site-footer FR-3 — Following the about link | existing browser scenario stays green | end-to-end |
| site-footer FR-3 — Following the privacy policy link | existing browser scenario stays green | end-to-end |
| site-footer FR-3 — Items on a phone | at 390 px the four items stand one under another with one left edge | end-to-end |
| site-footer FR-3 — Items on a medium screen | stylesheet tests find the two-column, row-gap and alert-span rules and component tests find their classes on the elements; at 420, 600 and 899 px two rows of two with aligned columns, 16 px apart, no label wrapped; the copyright above at 420 px and at the left at 600 px; a failed save's alert is as wide as the two columns | unit, integration, end-to-end |
| site-footer FR-3 — No room beside the notice | a stylesheet test finds wrapping from 600 px, switched off from 56.25em, and a component test finds its class on the element; at 600 px with the 2027 notice, and at 840 and 1440 px with 32 px default text, the notice stands above the navigation with no horizontal scroll | unit, integration, end-to-end |
| site-footer FR-3 — Items on a wide screen | at 900 px the four items share one row | end-to-end |
