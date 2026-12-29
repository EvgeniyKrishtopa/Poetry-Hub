# UI Plan

No new components. Value source: described. The owner chose the look on 2026-12-29 on the live home page, where the
three variants were drawn over the real covers (3:2, filled, aligned to the top; design D1).

| Screen | States | Components | Value source |
|---|---|---|---|
| `/`, «Избранные произведения», one and two columns | portrait picture, landscape picture, picture wider than 3:2: one cover height (FR-1); cover not loaded yet: the box holds its final size (FR-1); no picture: the placeholder picture, light and dark theme (FR-2, NFR-1); long title and long name cut at two lines, as today; `empty` and a failed read: the section is absent, as today | `WorkCard` (changed), `HomeFeaturedWorks` | described (FR-1, FR-2, NFR-1) |

Tokens stay: `card-border`, `card-bg`, `rounded-card`. `bg-surface` and `muted` leave the cover with the icon in group 2.
