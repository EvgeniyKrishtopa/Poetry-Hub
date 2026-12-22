# Test Plan

One row per acceptance criterion (the delta specs' scenarios).

| Requirement | Tests | Level |
|---|---|---|
| FR-1 poem: empty form, whitespace only, title too long at 61, title at 60 | poem form schema and new/edit poem form tests | integration |
| FR-1 poem: indented first line, line breaks count once, text over the limit | existing poem form and action tests stay green | integration |
| FR-1 poem: illustration rules, server checks a bypassed form, genre removed meanwhile | existing poem form and action tests stay green | integration |
| FR-1 collection: empty title, over-long at 61, server repeats the checks, sending, profile not public | collection form and create action tests | integration |
| FR-1 browser form says «Не более 60 символов.» | `new-poem-form-validation` scenario | end-to-end |
| FR-2 old 75-character poem title is cut without trailing blanks, short ones unchanged | SQL test running the migration's cut statement | integration |
| FR-2 old 75-character collection title is cut, short ones unchanged | SQL test running the migration's cut statement | integration |
| FR-2 direct call with a 61-character poem title is refused | poems SQL test | integration |
| FR-2 direct call with a 61-character collection title is refused | collections SQL test | integration |
| FR-3 counter reads «45 / 60» for a padded title, both forms | add, edit and create form tests | integration |
| FR-3 70 pasted characters stay, «70 / 60» in the error colour, described by the input | `TextField` tests and both form tests | integration |
| FR-3 error and counter stand in one row, error left, counter right | `TextField` structure test | unit |
| FR-3 the same row on the real layout at 320 and 896 px | browser check, task 2.3 | end-to-end |
| FR-4 long title in a featured card takes 2 lines, link name stays whole | browser check, task 3.6; `WorkCard` cap and name test | end-to-end |
| FR-4 author card name takes 2 lines | browser check; `AuthorCard` test | end-to-end |
| FR-4 latest list: title and name take 2 lines, hover shift and focus ring remain | browser check; latest list test for the inner capped element | end-to-end |
| FR-4 short title shows without «…» | browser check | end-to-end |
| FR-5 author page titles take 2 lines | browser check; author page list tests | end-to-end |
| FR-5 public and owner's collection pages take 2 lines | browser check; both list tests | end-to-end |
| FR-5 board and selection take 2 lines, handle and checkbox keep size, no sideways scroll | browser check; board row and selection tests | end-to-end |
| FR-6 current crumb takes 1 line, no sideways scroll | browser check; breadcrumbs view test | end-to-end |
| FR-6 long parent crumb takes 1 line and still links | browser check; breadcrumbs view test | end-to-end |
| FR-7 whole poem heading in balanced lines | poem view test for the class and whole text; browser check | end-to-end |
| FR-7 collection and author headings whole and balanced, no sideways scroll | heading tests of the three pages; browser check | end-to-end |
| FR-6 pointing at a cut label shows its whole text | breadcrumbs view test for `title` | integration |
| NFR-1 the link's accessible name holds the whole title | component tests query by the full name | integration |
| Long words wrap: 60-letter title, 60-letter names, ordinary text unchanged | `long-poem-title-wraps` scenario and browser check | end-to-end |
