# UI Plan

No new screen, component or layout: one existing field error changes its number («Файл должен быть не больше 4 МБ.»),
on the screens that already show it. No mockups (proposal.md, Impact).

| Screen | States | Components | Value source |
|---|---|---|---|
| `/account/author`, photo field | error (inline `text-danger` field error under the picker, described by the input) | `ImagePicker` (`src/shared/ui/ImagePicker/`), unchanged | described |
| `/account/poems/new` and `/account/poems/<id>/edit`, illustration field | error (inline `text-danger` field error under the picker, no preview, «Убрать иллюстрацию» shown) | `ImagePicker` (`src/shared/ui/ImagePicker/`), unchanged | described |

Criteria with a visible outcome: FR-1 (both rows). FR-2, FR-3, FR-4, NFR-1 and NFR-2 show nothing to a visitor.
