"use client";

import type {
  DndContextProps,
  DragEndEvent,
  DragOverEvent,
  DragStartEvent,
  KeyboardCoordinateGetter,
} from "@dnd-kit/core";
import { useId, useRef, useState } from "react";

import { enteredContainer } from "../model/board-drag";
import { beginDrag, cancelDrag, dragOver, endDrag, moveDrag } from "../model/board-drag-session";
import type { DragState, DragTransition } from "../model/board-drag-session.types";
import { resolveKeyboardDrag } from "../model/keyboard-drag-step";
import type { Arrangement, BoardLayout, DraggedItem, Drop, FocusTarget, PoemContainer } from "../model/work-ordering.types";

import { BOARD_ACCESSIBILITY, boardCollisionDetection } from "./board-dnd-config";
import { activatorOf, draggedItemOf, overTargetOf } from "./board-drag-ids";
import { useBoardSensors } from "./use-board-sensors";
import { useScreenReaderAnnouncement } from "./use-screen-reader-announcement";

interface UseBoardDragOptions {
  /** The arrangement the board shows when nothing is held: the optimistic one while a move sends, else the stored one. */
  readonly arrangement: Arrangement;
  /** The lists as the board shows them now. A drag keeps the ones it started with. */
  readonly layout: BoardLayout;
  /** Called once when a drag ends somewhere new: the move to store, and what takes focus when it is stored. */
  readonly onDrop: (drop: Drop, focusTarget: FocusTarget) => void;
  /** Called when a drag ends where it started or is cancelled: what takes focus at once. */
  readonly queueFocus: (target: FocusTarget) => void;
}

interface UseBoardDrag {
  /** What to render: the in-drag arrangement while an item is held, else the one given. */
  readonly arrangement: Arrangement;
  readonly activeItem: DraggedItem | null;
  /** The list a held poem has entered, when it differs from the one it came from. */
  readonly hoverContainer: PoemContainer | null;
  /** The text of the board's own polite live region. */
  readonly screenReaderAnnouncement: string;
  readonly dndProps: Pick<
    DndContextProps,
    "id" | "sensors" | "collisionDetection" | "onDragStart" | "onDragOver" | "onDragEnd" | "onDragCancel" | "accessibility"
  >;
}

/**
 * The `@dnd-kit` glue (design D4, D8). Each handler reads the library's event, asks the pure drag session
 * (`model/board-drag-session.ts`) what it leads to, and applies the answer; sensors, the keyboard rules, the live
 * region text and focus repair each live in their own module.
 */
export function useBoardDrag({ arrangement, layout, onDrop, queueFocus }: UseBoardDragOptions): UseBoardDrag {
  // The library names the handles' instructions by it, and Next keeps a left page in the document: two boards with one
  // id would share the text of the hidden one.
  const contextId = useId();
  const [drag, setDrag] = useState<DragState | null>(null);
  // The keyboard getter and the handlers read the latest step synchronously, before React re-renders.
  const latestDragRef = useRef<DragState | null>(null);

  const { screenReaderAnnouncement, announceToScreenReader } = useScreenReaderAnnouncement();

  function applyTransition(transition: DragTransition) {
    latestDragRef.current = transition.state;
    setDrag(transition.state);
    if (transition.announcement !== null) {
      announceToScreenReader(transition.announcement.event, transition.announcement.before, transition.announcement.after);
    }
    if (transition.outcome === null) return;
    const { drop, focusTarget } = transition.outcome;
    // A move to store takes its focus target along: a stored one uses it, a refused one gives focus to its alert.
    if (drop === null) queueFocus(focusTarget);
    else onDrop(drop, focusTarget);
  }

  // The coordinates never move: each step is applied to the arrangement itself, so the keyboard and the pointer end in
  // the same arrangement functions (design D8). The rules are in `resolveKeyboardDrag`.
  const getKeyboardCoordinates: KeyboardCoordinateGetter = (event, { currentCoordinates }) => {
    const state = latestDragRef.current;
    const outcome = resolveKeyboardDrag(event.code, state);
    if (outcome.kind === "ignored") return undefined;

    event.preventDefault();
    if (outcome.kind === "moved" && state !== null) applyTransition(moveDrag(state, outcome.arrangement));
    return currentCoordinates;
  };

  const sensors = useBoardSensors(getKeyboardCoordinates);

  function onDragStart(event: DragStartEvent) {
    const item = draggedItemOf(event.active.data.current);
    if (item === null) return;
    applyTransition(beginDrag(arrangement, layout, item));
  }

  function onDragOver(event: DragOverEvent) {
    const state = latestDragRef.current;
    if (state === null) return;
    const over = overTargetOf(event.over?.data.current);
    if (over === null) return;
    applyTransition(dragOver(state, over, activatorOf(event.activatorEvent)));
  }

  function onDragEnd(event: DragEndEvent) {
    const state = latestDragRef.current;
    if (state === null) return;
    applyTransition(endDrag(state, { activator: activatorOf(event.activatorEvent), isOverTarget: event.over !== null }));
  }

  function onDragCancel() {
    const state = latestDragRef.current;
    if (state === null) return;
    applyTransition(cancelDrag(state));
  }

  return {
    arrangement: drag?.arrangement ?? arrangement,
    activeItem: drag?.item ?? null,
    hoverContainer:
      drag?.item.type === "poem" && drag.origin !== null ? enteredContainer(drag.arrangement, drag.item.id, drag.origin) : null,
    screenReaderAnnouncement,
    dndProps: {
      id: contextId,
      sensors,
      collisionDetection: boardCollisionDetection,
      onDragStart,
      onDragOver,
      onDragEnd,
      onDragCancel,
      accessibility: BOARD_ACCESSIBILITY,
    },
  };
}
