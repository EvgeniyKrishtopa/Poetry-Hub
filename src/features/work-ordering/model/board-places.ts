import { isSameContainer } from "./arrange-drop";
import type { Arrangement, BoardLayout, BoardPoem, PoemContainer } from "./work-ordering.types";

/**
 * A place for a poem: a list and an index in that list with the lifted poem taken out, so `index` is the same number
 * a drop sends. An open list of `n` other poems has `n + 1` places, an empty or a closed one has its first place only.
 */
export interface Place {
  readonly container: PoemContainer;
  readonly index: number;
}

export type KeyboardStepDirection = "up" | "down";

interface ListedPoems {
  readonly container: PoemContainer;
  readonly poems: readonly BoardPoem[];
}

/** Whether the board shows a list's poems: the free poems always, a collection's only while it is open. */
export function isOpenList(layout: BoardLayout, container: PoemContainer): boolean {
  return container.kind === "free" || layout.openCollectionIds.has(container.collectionId);
}

/** The lists in reading order: each collection's poems, then the free poems where the layout has them. */
function listsInReadingOrder(arrangement: Arrangement, layout: BoardLayout): readonly ListedPoems[] {
  const collectionLists = arrangement.collections.map(
    (collection): ListedPoems => ({
      container: { kind: "collection", collectionId: collection.id },
      poems: collection.poems,
    }),
  );
  if (!layout.hasFreeList) return collectionLists;
  return [...collectionLists, { container: { kind: "free" }, poems: arrangement.freePoems }];
}

/** Every place a lifted poem can take, in the board's reading order (FR-7). */
export function boardPlaces(arrangement: Arrangement, layout: BoardLayout, poemId: string): readonly Place[] {
  return listsInReadingOrder(arrangement, layout).flatMap(({ container, poems }) => {
    const others = poems.filter((poem) => poem.id !== poemId).length;
    const places = isOpenList(layout, container) ? others + 1 : 1;
    return Array.from({ length: places }, (_, index): Place => ({ container, index }));
  });
}

/**
 * The place one ArrowUp or ArrowDown away from the current one, crossing from the end of a list into the start of
 * the next; `null` at the first and the last place of the board, with no wrap (FR-7).
 */
export function nextKeyboardPlace(
  arrangement: Arrangement,
  layout: BoardLayout,
  poemId: string,
  current: Place,
  direction: KeyboardStepDirection,
): Place | null {
  const places = boardPlaces(arrangement, layout, poemId);
  const position = places.findIndex(
    (place) => isSameContainer(place.container, current.container) && place.index === current.index,
  );
  if (position === -1) return null;

  return places[direction === "down" ? position + 1 : position - 1] ?? null;
}

/**
 * The place one ArrowUp or ArrowDown away for a collection, among the collections only (FR-7). `index` is a place
 * with the lifted collection taken out, as in a drop; `null` at the first and the last place.
 */
export function nextKeyboardCollectionIndex(otherCollections: number, current: number, direction: KeyboardStepDirection): number | null {
  const next = direction === "down" ? current + 1 : current - 1;
  return next < 0 || next > otherCollections ? null : next;
}
