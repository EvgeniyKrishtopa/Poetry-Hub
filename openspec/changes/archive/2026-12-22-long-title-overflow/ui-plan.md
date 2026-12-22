# UI Plan

No new components. Value source: the approved Claude Design canvas (boards listed under `## Mockups` in
`proposal.md`), read from its HTML.

| Screen | States | Components | Value source |
|---|---|---|---|
| `/` | long title cut, long name cut, short title whole; `loading`, `empty` as today | `WorkCard`, `AuthorCard`, `HomeLatestWorks` | Claude Design `LtHome-*` (FR-4, NFR-1) |
| Author page | long title cut, heading balanced; `loading`, `empty`, `error` as today | `PoemTitleList`, `PublicCollectionsSection` | Claude Design `LtAuthor-*` (FR-5, NFR-1) |
| Public collection page | long title cut, heading balanced; as today | `PoemTitleList` | Claude Design `LtColl-*` (FR-5) |
| Owner's collection page | long title cut, heading balanced; as today | `CollectionPoemList` | Claude Design `LtCollMine-*` (FR-5) |
| `/account/poems` board | long title cut, handle keeps size; `offline` as today | `SortableWorkBoard` / `BoardRow` | Claude Design `LtBoard-*` (FR-5) |
| Collection poems selection | long title cut, checkbox keeps size; `offline` as today | `CollectionPoemsForm` | Claude Design `LtCollEdit-*` (FR-5) |
| Add and edit poem forms | counter under limit, over limit, counter with error in one row; `offline` as today | `TextField` | Claude Design `LtWorkNew-*`, `LtWorkEdit-*`, `LtField-*` (FR-3, FR-1) |
| Create and edit collection forms | same three counter states; `offline` as today | `TextField` | Claude Design `LtCollNew-*`, `LtCollEdit-*`, `LtField-*` (FR-3, FR-1) |
| Breadcrumb trail, every page but `/` | each label on one line, long label cut, whole text on hover | `BreadcrumbsView` | Claude Design, any `Lt*` board with crumbs (FR-6) |
| Poem page, public and owner's | heading whole, balanced lines | `PoemView` | Claude Design `LtWork-*`, `LtWorkWord-*` (FR-7) |
