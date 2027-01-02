// @vitest-environment node
import type { CollisionDetection, DroppableContainer } from "@dnd-kit/core";
import { describe, expect, it } from "vitest";

import { boardCollisionDetection } from "../../hooks/board-dnd-config";
import { closedRowDroppableId, listDroppableId } from "../../hooks/board-drag-ids";

type CollisionArgs = Parameters<CollisionDetection>[0];

const ROW_WIDTH = 300;

interface Zone {
  readonly id: string;
  readonly data: unknown;
  readonly top: number;
  readonly height: number;
}

function rectOf(top: number, height: number) {
  return { top, height, bottom: top + height, left: 0, width: ROW_WIDTH, right: ROW_WIDTH };
}

const AUTUMN_LIST = { kind: "list", container: { kind: "collection", collectionId: "autumn" } } as const;

// A tall closed row with a poem right above it and a collection's own droppable on the same place.
const ZONES: readonly Zone[] = [
  { id: "poem-above", data: { kind: "poem", id: "poem-above" }, top: 0, height: 32 },
  { id: closedRowDroppableId("autumn"), data: AUTUMN_LIST, top: 32, height: 120 },
  { id: "autumn", data: { kind: "collection", id: "autumn" }, top: 32, height: 120 },
  { id: listDroppableId({ kind: "free" }), data: { kind: "list", container: { kind: "free" } }, top: 400, height: 40 },
];

/** What the board says `held` is over, with the pointer at `pointerY` and the dragged row centred on it. */
function overAt(held: { readonly kind: string; readonly id: string }, pointerY: number, zones = ZONES) {
  const dragged = rectOf(pointerY - 16, 32);
  const args = {
    active: { id: held.id, data: { current: held } },
    collisionRect: dragged,
    droppableRects: new Map(zones.map((zone) => [zone.id, rectOf(zone.top, zone.height)])),
    droppableContainers: zones.map((zone) => ({ id: zone.id, data: { current: zone.data } }) as DroppableContainer),
    pointerCoordinates: { x: 20, y: pointerY },
  } as unknown as CollisionArgs;
  return boardCollisionDetection(args)[0]?.id;
}

const POEM = { kind: "poem", id: "held" };

describe("boardCollisionDetection", () => {
  // implements FR-4 of collapsible-collections-and-polish
  it("gives a held poem to a closed collection anywhere on its row, its edges included", () => {
    expect(overAt(POEM, 34)).toBe("closed-row:autumn");
    expect(overAt(POEM, 90)).toBe("closed-row:autumn");
    expect(overAt(POEM, 150)).toBe("closed-row:autumn");
  });

  // implements FR-3 of drag-and-drop-ordering
  it("takes the nearest poem or list outside every closed row", () => {
    expect(overAt(POEM, 20)).toBe("poem-above");
    expect(overAt(POEM, 390)).toBe("list:free");
  });

  // implements FR-5 of drag-and-drop-ordering: a collection never nests
  it("offers a held collection the other collections only", () => {
    expect(overAt({ kind: "collection", id: "winter" }, 90)).toBe("autumn");
  });
});
