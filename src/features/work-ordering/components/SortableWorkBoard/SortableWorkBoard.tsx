"use client";

import { DndContext } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { useId, useState } from "react";

import { useConnection } from "@/shared/lib/network/use-connection";
import { Alert, ConnectionNotice } from "@/shared/ui";

import { useBoardDrag } from "../../hooks/use-board-drag";
import { useFocusRepair } from "../../hooks/use-focus-repair";
import { useMoveSubmit } from "../../hooks/use-move-submit";
import { countPoems } from "../../model/board-lookup";
import { boardPoemsTotal, MOVE_FAILURE_MESSAGES } from "../../model/work-ordering-messages";
import type { Arrangement, BoardLayout } from "../../model/work-ordering.types";
import { BoardCollectionItem } from "../BoardCollectionItem/BoardCollectionItem";
import { BoardPoemList } from "../BoardPoemList/BoardPoemList";
import { BoardSectionHeading } from "../BoardSectionHeading/BoardSectionHeading";

import type { SortableWorkBoardProps } from "./SortableWorkBoard.types";

const NO_OPEN_COLLECTIONS: ReadonlySet<string> = new Set();

function withToggled(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(ids);
  const wasThere = next.delete(id);
  if (!wasThere) next.add(id);
  return next;
}

/**
 * The interactive board: lists, handles, drop areas, the failure alert and the live region. The dropped place is an
 * optimistic arrangement that falls back to the stored one when the move is refused (design D4).
 */
export function SortableWorkBoard({ collections: storedCollections, freePoems: storedFreePoems }: SortableWorkBoardProps) {
  const headingId = useId();
  const { status: connectionStatus, isOnline } = useConnection();
  // Only the buttons change it: an emptied collection stays open for its next poem.
  const [openCollectionIds, setOpenCollectionIds] = useState(NO_OPEN_COLLECTIONS);
  const layout: BoardLayout = { openCollectionIds, hasFreeList: true };

  const storedArrangement: Arrangement = { collections: storedCollections, freePoems: storedFreePoems };
  const { rootRef, queueFocus } = useFocusRepair();
  const {
    arrangement: shown,
    isPending,
    alertReason,
    submitMove,
  } = useMoveSubmit({ arrangement: storedArrangement, queueFocus });
  const handlesDisabled = isPending || !isOnline;
  const board = useBoardDrag({ arrangement: shown, layout, onDrop: submitMove, queueFocus });

  const { collections, freePoems } = board.arrangement;
  const poemsTotal = countPoems(board.arrangement);
  const heldPoemId = board.activeItem?.type === "poem" ? board.activeItem.id : null;
  const heldCollectionId = board.activeItem?.type === "collection" ? board.activeItem.id : null;
  const targetCollectionId = board.hoverContainer?.kind === "collection" ? board.hoverContainer.collectionId : null;

  function toggleCollection(collectionId: string) {
    // The places a held item can take were fixed when it was lifted.
    if (board.activeItem !== null) return;
    setOpenCollectionIds((current) => withToggled(current, collectionId));
  }

  return (
    // Clipped sideways so a lifted item dragged toward the edge never gives the page a horizontal scrollbar.
    <div ref={rootRef} className="flex flex-col gap-4 self-stretch overflow-x-clip" aria-busy={isPending}>
      <ConnectionNotice status={connectionStatus} />
      {alertReason !== null && (
        // Focusable by script only: focus lands here after a refused or failed move (FR-6, FR-11).
        <div data-move-alert tabIndex={-1}>
          <Alert tone="danger">{MOVE_FAILURE_MESSAGES[alertReason]}</Alert>
        </div>
      )}
      {poemsTotal > 0 && <p className="text-sm text-muted">{boardPoemsTotal(poemsTotal)}</p>}
      <DndContext {...board.dndProps}>
        {collections.length > 0 && (
          <section aria-labelledby={headingId} className="flex flex-col gap-4">
            <BoardSectionHeading id={headingId} />
            <SortableContext items={collections.map((collection) => collection.id)} strategy={verticalListSortingStrategy}>
              <ul className="border-t border-border">
                {collections.map((collection) => (
                  <BoardCollectionItem
                    key={collection.id}
                    collection={collection}
                    isOpen={openCollectionIds.has(collection.id)}
                    onToggle={() => toggleCollection(collection.id)}
                    isLifted={collection.id === heldCollectionId}
                    isTarget={collection.id === targetCollectionId}
                    heldPoemId={heldPoemId}
                    handlesDisabled={handlesDisabled}
                  />
                ))}
              </ul>
            </SortableContext>
          </section>
        )}
        <BoardPoemList
          container={{ kind: "free" }}
          poems={freePoems}
          isOpen
          heldPoemId={heldPoemId}
          handlesDisabled={handlesDisabled}
        />
      </DndContext>
      {/* The board's own live region: the library's built-in one is silent, so each event is read once (NFR-4). */}
      <div role="status" aria-live="polite" className="sr-only">
        {board.screenReaderAnnouncement}
      </div>
    </div>
  );
}
