"use client";

import { DndContext } from "@dnd-kit/core";

import { useConnection } from "@/shared/lib/network/use-connection";

import { useBoardDrag } from "../../hooks/use-board-drag";
import { useFocusRepair } from "../../hooks/use-focus-repair";
import { useMoveSubmit } from "../../hooks/use-move-submit";
import type { Arrangement, BoardLayout } from "../../model/work-ordering.types";
import { BoardPoemList } from "../BoardPoemList/BoardPoemList";
import { MoveAlert } from "../MoveAlert/MoveAlert";

import type { CollectionPoemsOrderProps } from "./CollectionPoemsOrder.types";

/**
 * A collection's poems on its own page, in an order the author can change. It is the board with one open collection
 * and no free list, so a poem never leaves (design D7). The page shows the connection notice, this list only disables
 * its handles.
 */
export function CollectionPoemsOrder({ collection }: CollectionPoemsOrderProps) {
  const { isOnline } = useConnection();
  const layout: BoardLayout = { openCollectionIds: new Set([collection.id]), hasFreeList: false };

  const storedArrangement: Arrangement = { collections: [collection], freePoems: [] };
  const { rootRef, queueFocus } = useFocusRepair();
  const {
    arrangement: shown,
    isPending,
    alertReason,
    submitMove,
  } = useMoveSubmit({ arrangement: storedArrangement, queueFocus });
  const board = useBoardDrag({ arrangement: shown, layout, onDrop: submitMove, queueFocus });

  // The arrangement holds this one collection.
  const poems = board.arrangement.collections.flatMap((shownCollection) => shownCollection.poems);

  // No element at all: the page hides its empty wrapper. The state stays, so the alert of a move that found the
  // collection emptied in another tab still comes up.
  if (poems.length === 0 && alertReason === null) return null;

  return (
    // Clipped sideways so a lifted item dragged toward the edge never gives the page a horizontal scrollbar.
    <div ref={rootRef} className="flex flex-col gap-4 overflow-x-clip" aria-busy={isPending}>
      <MoveAlert reason={alertReason} />
      {poems.length > 0 && (
        <DndContext {...board.dndProps}>
          <BoardPoemList
            variant="flat"
            container={{ kind: "collection", collectionId: collection.id }}
            poems={poems}
            isOpen
            heldPoemId={board.activeItem?.id ?? null}
            handlesDisabled={isPending || !isOnline}
          />
        </DndContext>
      )}
      {/* The list's own live region: the library's built-in one is silent, so each event is read once. */}
      <div role="status" aria-live="polite" className="sr-only">
        {board.screenReaderAnnouncement}
      </div>
    </div>
  );
}
