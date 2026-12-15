import type { Poem } from "../model/poem.types";

export const FIXTURE_AUTHOR_ID = "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b";

export const NIGHT_STATION: Poem = {
  id: "30000000-0000-4000-8000-000000000052",
  title: "Ночной вокзал",
  text: "Табло мигает жёлтыми словами,\nПоследний поезд медлит у перрона.",
  illustrationUrl: null,
  illustrationSize: null,
  publishedAt: "2026-07-01",
  modifiedAt: "2026-07-01",
  genreId: null,
  collectionId: null,
};

export const AUTUMN_GARDEN: Poem = {
  id: "30000000-0000-4000-8000-000000000051",
  title: "Осенний сад",
  text: [
    "Листва ложится на дорожки,",
    "Шуршит под шагом тишина,",
    "И капли светятся, как брошки,",
    "На тёмной ветке у окна.",
    "",
    "Ещё тепло, но день короче,",
    "И пахнет яблоком в траве,",
    "И сад молчит, и между прочим",
    "Хранит всё лето в голове.",
  ].join("\n"),
  // Short on purpose: next/image's `preload` builds a selector from every srcset URL, and jsdom
  // rejects selectors over 2048 characters, which a real-length Storage URL exceeds.
  illustrationUrl: "http://127.0.0.1:54321/storage/v1/object/public/poem-illustrations/a.jpg",
  // Left unsized so the default fixture takes the older-illustration path; a test passes a size to take the other.
  illustrationSize: null,
  publishedAt: "2026-03-12",
  // A later date than the publication, so a test can tell the two apart.
  modifiedAt: "2026-04-02",
  genreId: "lyric",
  collectionId: null,
};
