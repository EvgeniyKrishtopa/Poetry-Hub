"use client";

import { useDroppable } from "@dnd-kit/core";
import { useSortable } from "@dnd-kit/sortable";

import { closedRowDroppableId } from "../../hooks/board-drag-ids";
import { boardCollectionPath } from "../../model/board-paths";
import { collectionHandleLabel, collectionPoemCount, WORK_BOARD_COPY } from "../../model/work-ordering-messages";
import type { PoemContainer } from "../../model/work-ordering.types";
import { BoardPoemList } from "../BoardPoemList/BoardPoemList";
import { BoardRow } from "../BoardRow/BoardRow";
import { CollectionToggle } from "../CollectionToggle/CollectionToggle";

import styles from "./BoardCollectionItem.module.css";
import type { BoardCollectionItemProps } from "./BoardCollectionItem.types";

/**
 * One collection: a sortable item whose handle is its only drag activator, holding its own nested poem list. Closed,
 * its whole row takes a held poem in place of the list it hides (collapsible-collections-and-polish D4).
 */
export function BoardCollectionItem({
  collection,
  isOpen,
  onToggle,
  isLifted,
  isTarget,
  heldPoemId,
  handlesDisabled,
}: BoardCollectionItemProps) {
  const container: PoemContainer = { kind: "collection", collectionId: collection.id };
  const hasPoems = collection.poems.length > 0;

  const { attributes, listeners, setNodeRef, setActivatorNodeRef, transform, transition } = useSortable({
    id: collection.id,
    data: { kind: "collection", id: collection.id },
    attributes: { roleDescription: WORK_BOARD_COPY.draggableRole },
  });
  const { setNodeRef: setClosedRowRef } = useDroppable({
    id: closedRowDroppableId(collection.id),
    data: { kind: "list", container },
    // An empty collection has its drop area, an open one its list.
    disabled: isOpen || !hasPoems,
  });

  function setItemRef(item: HTMLLIElement | null) {
    setNodeRef(item);
    setClosedRowRef(item);
  }

  const stateClass = [isLifted ? styles.lifted : "", isTarget ? styles.target : ""].join(" ");

  return (
    <li
      ref={setItemRef}
      className={`${styles.collection} ${stateClass}`}
      style={{ transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined, transition }}
    >
      <BoardRow
        variant="collection"
        itemId={collection.id}
        title={collection.title}
        href={boardCollectionPath(collection.id)}
        handleLabel={collectionHandleLabel(collection.title)}
        // The whole collection box is drawn lifted, so its own row stays plain.
        isLifted={false}
        handleDisabled={handlesDisabled}
        activatorRef={setActivatorNodeRef}
        attributes={attributes}
        listeners={listeners}
        countText={collectionPoemCount(collection.poems.length)}
        toggle={
          hasPoems && (
            <CollectionToggle
              collectionId={collection.id}
              collectionTitle={collection.title}
              isOpen={isOpen}
              onToggle={onToggle}
            />
          )
        }
      />
      <BoardPoemList
        container={container}
        poems={collection.poems}
        isOpen={isOpen}
        heldPoemId={heldPoemId}
        handlesDisabled={handlesDisabled}
      />
    </li>
  );
}
