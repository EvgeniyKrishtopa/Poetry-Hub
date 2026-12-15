# UI plan

| Screen | States | Components | Value source |
| --- | --- | --- | --- |
| Public poem page `/authors/<id>/poems/<poemId>` | loading, error, not found (unchanged); loaded with and without an illustration, with and without a genre | `PoemView` (held illustration box, new author line). No new component. | Claude Design, boards `YtPoemAuthor`, `YtPoemAuthor2` |
| Own poem page `/account/poems/<poemId>` | unchanged | `PoemView` (held illustration box only, no author line) | Described |

The home, author and collection pages change only in loading priority and hidden data, nothing visible.

## Author line values (from the mockup, mapped to tokens)

- Placement: directly under the title, 8 px below it (title and line form one group); the gap to the text and
  to the illustration stays `gap-block`.
- Type: a link in `font-display`, `text-xl` (18 to 20 px), line height 1.4, colour `accent`, no underline.
- Long name: wraps, left-aligned (`overflow-wrap: anywhere`).
- Hover: colour `title-hover`, 1 px underline offset 4 px, 0.2 s colour transition, none under reduced motion.
- Keyboard focus: 2 px `accent` outline, offset 3 px, radius 2 px; the name keeps the `accent` colour. This
  differs from the title links, which also turn `title-hover` on focus: the mockup wins here.
