# Tasks

## 1. Covers of one height <!-- isolated -->

- [x] 1.1 FR-1: give the cover image in `WorkCard` the fixed 3:2 box, filled and aligned to the top (design D1, D4);
      correct the comments that say 16:9 or «real ratio» in `WorkCard` and `home.constants.ts`
- [x] 1.2 FR-1: component tests for the box and the fill; replace the two tests of ui-polish-and-theme-switcher FR-7 and
      the 16:9 check of home-page-sections NFR-3, whose behaviour this change ends
- [x] 1.3 FR-1: update the `WorkCard` row of `docs/design-system.md`

## 2. Shared picture for poems without one <!-- isolated -->

- [x] 2.1 FR-2, NFR-1: save the owner's `public/poem-cover-placeholder.png` as `public/poem-cover-placeholder.jpg`, at
      most 400 KB, and delete the PNG
- [x] 2.2 FR-2: show it through the same image element when a poem has no picture, and remove the icon branch
      (design D2); `PLACEHOLDER_ICON_SIZE` stays for `AuthorCard`, its comment names only the photo
- [x] 2.3 FR-2, NFR-1: component tests for the placeholder card: the picture, the empty `alt`, the link name, no icon;
      the four-card test now expects 4 images and no icon
- [x] 2.4 NFR-1: unit test of the file under `src/features/home/tests/`: JPEG, 3:2, at least 1200 px wide, at most 400 KB (design D5)
- [x] 2.5 FR-2: update the `WorkCard` row and the `surface` token's «cover placeholders» note in
      `docs/design-system.md`

## 3. Check in a browser <!-- judgement-heavy -->

- [x] 3.1 FR-1, FR-2: extend `tests/web-qa-scenarios/home-sections.spec.ts`: the featured card without a picture has a
      loaded 3:2 cover at 360 px and at 1280 px
- [x] 3.2 FR-1, FR-2: check `/` by hand at 320 px and at 896 px, in both themes, with a portrait, a landscape and a missing
      picture and one wider than 3:2: equal cover heights, the top of the portrait picture visible, both sides of the wide
      one cut equally, cards of a row ending on one line, long titles still cut at two lines. The seeded poems have no
      pictures: upload them through the edit form on the local stack first
