"use client";

import { useDroppable } from "@dnd-kit/core";
import { SortableContext, verticalListSortingStrategy } from "@dnd-kit/sortable";

import { listDroppableId } from "../../hooks/board-drag-ids";
import { WORK_BOARD_COPY } from "../../model/work-ordering-messages";
import { BoardPoemItem } from "../BoardPoemItem/BoardPoemItem";

import styles from "./BoardPoemList.module.css";
import type { BoardPoemListProps } from "./BoardPoemList.types";

/**
 * One list of poems: a collection's nested list or the free poems. It is a droppable of its own so a poem can be
 * dropped into it when it is empty; an empty list shows its drop area only while a poem is held (FR-3, FR-4). A closed
 * collection that a held poem has entered shows that poem alone, so the author sees what they hold.
 */
export function BoardPoemList({
  variant = "board",
  container,
  poems,
  isOpen,
  heldPoemId,
  handlesDisabled,
}: BoardPoemListProps) {
  const { setNodeRef, isOver } = useDroppable({
    id: listDroppableId(container),
    data: { kind: "list", container },
  });
  const isFree = container.kind === "free";
  const shownPoems = isOpen ? poems : poems.filter((poem) => poem.id === heldPoemId);
  const showsDropArea = poems.length === 0 && heldPoemId !== null;

  // Nothing to show: no markup, and no droppable to hover.
  if (shownPoems.length === 0 && !showsDropArea) return null;

  const boardListClass = isFree ? styles.free : styles.nested;
  const listClass = variant === "flat" ? styles.flat : boardListClass;
  const areaClass = isFree ? styles.freeArea : styles.collectionArea;
  const areaText = isFree ? WORK_BOARD_COPY.emptyFreeArea : WORK_BOARD_COPY.emptyCollectionArea;

  return (
    <SortableContext items={shownPoems.map((poem) => poem.id)} strategy={verticalListSortingStrategy}>
      <ul ref={setNodeRef} className={listClass}>
        {showsDropArea ? (
          <li className={`${areaClass} ${isOver ? styles.over : ""}`}>{areaText}</li>
        ) : (
          shownPoems.map((poem) => (
            <BoardPoemItem
              key={poem.id}
              poem={poem}
              rowVariant={variant === "flat" ? "flatPoem" : "poem"}
              isLifted={poem.id === heldPoemId}
              handlesDisabled={handlesDisabled}
            />
          ))
        )}
      </ul>
    </SortableContext>
  );
}
