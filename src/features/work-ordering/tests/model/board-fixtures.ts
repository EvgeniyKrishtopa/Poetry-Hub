import type { Arrangement, BoardLayout } from "../../model/work-ordering.types";

/** «Осень» holds А, Б, В; «Зима» holds Г; «Пустой» holds nothing; the free poems are Д, Е. */
export const BOARD: Arrangement = {
  collections: [
    {
      id: "autumn",
      title: "Осень",
      poems: [
        { id: "a", title: "А" },
        { id: "b", title: "Б" },
        { id: "c", title: "В" },
      ],
    },
    { id: "winter", title: "Зима", poems: [{ id: "d", title: "Г" }] },
    { id: "empty", title: "Пустой", poems: [] },
  ],
  freePoems: [
    { id: "e", title: "Д" },
    { id: "f", title: "Е" },
  ],
};

/** A board whose named collections are open, the rest closed, with the free poems below. */
export function layoutWithOpen(...collectionIds: readonly string[]): BoardLayout {
  return { openCollectionIds: new Set(collectionIds), hasFreeList: true };
}

/** Every collection of `BOARD` open. */
export const ALL_OPEN = layoutWithOpen("autumn", "winter", "empty");

export function poemIds(arrangement: Arrangement, collectionId: string | null): string[] {
  if (collectionId === null) return arrangement.freePoems.map((poem) => poem.id);
  return arrangement.collections.find((collection) => collection.id === collectionId)?.poems.map((poem) => poem.id) ?? [];
}
