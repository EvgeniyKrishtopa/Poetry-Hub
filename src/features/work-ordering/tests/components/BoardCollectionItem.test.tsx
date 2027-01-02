import { DndContext, useDndContext } from "@dnd-kit/core";
import { SortableContext } from "@dnd-kit/sortable";
import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";

import { BoardCollectionItem } from "../../components/BoardCollectionItem/BoardCollectionItem";
import { closedRowDroppableId } from "../../hooks/board-drag-ids";
import type { BoardCollection } from "../../model/work-ordering.types";

type DropTargets = ReturnType<typeof useDndContext>["droppableContainers"];

const FILLED: BoardCollection = { id: "autumn", title: "Осень", poems: [{ id: "a", title: "А" }] };
const EMPTY: BoardCollection = { id: "autumn", title: "Осень", poems: [] };

/** Renders one collection in the library's real drag context and hands out the drop targets it registered there. */
function renderItem(collection: BoardCollection, isOpen: boolean) {
  let targets: DropTargets | undefined;

  function TargetsProbe() {
    targets = useDndContext().droppableContainers;
    return null;
  }

  const board = (isOpenNow: boolean) => (
    <DndContext>
      <SortableContext items={[collection.id]}>
        <ul>
          <BoardCollectionItem
            collection={collection}
            isOpen={isOpenNow}
            onToggle={vi.fn()}
            isLifted={false}
            isTarget={false}
            heldPoemId={null}
            handlesDisabled={false}
          />
        </ul>
      </SortableContext>
      <TargetsProbe />
    </DndContext>
  );
  const view = render(board(isOpen));

  return {
    closedRowTarget: () => {
      const id = closedRowDroppableId(collection.id);
      return targets?.getEnabled().find((target) => target.id === id);
    },
    setOpen: (isOpenNow: boolean) => view.rerender(board(isOpenNow)),
  };
}

describe("BoardCollectionItem", () => {
  // implements FR-4 of collapsible-collections-and-polish
  it("takes a held poem on the whole row of a closed collection, as a drop into its list", () => {
    const item = renderItem(FILLED, false);

    const target = item.closedRowTarget();

    expect(target?.node.current).toBe(screen.getByRole("listitem"));
    expect(target?.data.current).toEqual({
      kind: "list",
      container: { kind: "collection", collectionId: "autumn" },
    });
  });

  // implements FR-4 of collapsible-collections-and-polish: an open list takes the poem at the place under the pointer
  it("stops taking poems on the row while the collection is open, and takes them again once it is closed", () => {
    const item = renderItem(FILLED, true);
    expect(item.closedRowTarget()).toBeUndefined();

    item.setOpen(false);
    expect(item.closedRowTarget()).toBeDefined();

    item.setOpen(true);
    expect(item.closedRowTarget()).toBeUndefined();
  });

  // implements FR-4 of collapsible-collections-and-polish: an empty collection has its own drop area
  it("leaves the row of an empty collection out", () => {
    const item = renderItem(EMPTY, false);

    expect(item.closedRowTarget()).toBeUndefined();
  });
});
