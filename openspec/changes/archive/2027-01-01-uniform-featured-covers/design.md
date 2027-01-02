# Design

## Context

`WorkCard` (`src/features/home/components/WorkCard/`) has two branches: a `next/image` at the picture's own ratio, or a
16:9 grey box with an icon when `coverUrl` is `null`. It is the only place that shows a cover on the home page. The data
read already gives `coverUrl: string | null` and does not change.

## Goals / Non-Goals

Goal: one markup path for every cover. Non-goal: a shared cover component; no other feature shows a cropped cover.

## Decisions

**D1. A fixed 3:2 box with `object-fit: cover`, aligned to the top.** The image element itself gets
`aspect-[3/2] w-full object-cover object-top`; no wrapper. `object-top` keeps the horizontal position at the centre, so
a wide picture loses both sides equally. Authors put the poem's title at the top of the picture, so the top is the part
to keep. The three pictures live now are 2:3, 4:3 and 3:2.
Rejected by the owner on the live page: a centred crop (cuts the title off a portrait picture) and the whole picture
over its own blurred copy (a portrait picture becomes a narrow, unreadable strip). A focal point chosen by the author
needs a column and a control: not asked for.

**D2. The placeholder is a file in `public/`, addressed by a constant.** `WORK_COVER_PLACEHOLDER_PATH =
"/poem-cover-placeholder.jpg"` in `home.constants.ts`, the same way as `HERO_IMAGE_PATH`. `WorkCard` renders
`work.coverUrl ?? WORK_COVER_PLACEHOLDER_PATH` through the one `next/image`, so the icon branch goes away and the
optimizer serves AVIF or WebP. `coverUrl` stays `null` in the data: which picture stands in for a missing one is a
matter of presentation.
Rejected: a picture in Contentful (a request and a failure state for a picture that never changes).

**D3. One picture for both themes.** It is mid-dark, so it holds on the light and on the dark card. A second file
would need a theme switch in markup for no visible gain.

**D4. `WORK_COVER_WIDTH` × `WORK_COVER_HEIGHT` become 900 × 600.** They only have to state the box's ratio;
`WORK_COVER_SIZES` stays, because the box is still as wide as the card.

**D5. The file is guarded by a test.** A unit test reads the file and checks its format, ratio, width and weight, so
a later replacement cannot break the card unnoticed. `sharp` is already a dependency. The path has no content hash, so a
replacement gets a new file name and a new constant value: under the old name a cache could keep serving the old picture.

No flow crosses a new system boundary, so there is no sequence diagram.

## Risks / Trade-offs

- A picture whose subject is at the bottom loses it on the card → accepted by the owner; the poem page shows it whole.
- A picture much wider than 3:2 is scaled up a little, because `sizes` describes the box and not the cropped picture →
  accepted: at 21:9 the factor is about 1.6, and the featured pictures are chosen by the admin.
- The owner's picture came as a 2.3 MB PNG → it is saved as a JPEG and the PNG is deleted, so `public/` serves one
  file. A trial at quality 82 gave 389 KB at 1536 × 1024, close to the 400 KB limit; a lower quality is fine, because the
  optimizer compresses the picture again.
