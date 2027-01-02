import type { DraggableAttributes, DraggableSyntheticListeners } from "@dnd-kit/core";
import type { ReactNode, Ref } from "react";

export interface BoardRowProps {
  /**
   * A collection's title is 18 px, bold, in the text face; a poem's is 16 px in the display face, or 18 px in the flat
   * list of a collection's own page.
   */
  readonly variant: "collection" | "poem" | "flatPoem";
  /** The item's id; the handle carries it so focus can be put back on the handle after a drop. */
  readonly itemId: string;
  readonly title: string;
  readonly href: string;
  /** The handle's accessible name (FR-7). */
  readonly handleLabel: string;
  /** True while this item is the one held: it is drawn lifted. */
  readonly isLifted: boolean;
  /** Natively disabled: a disabled handle can't start a drag, and a drag already running goes on (FR-6). */
  readonly handleDisabled: boolean;
  readonly activatorRef: Ref<HTMLButtonElement>;
  readonly attributes: DraggableAttributes;
  readonly listeners: DraggableSyntheticListeners;
  /** A collection's number of poems, in words. */
  readonly countText?: string;
  /** The button that opens a collection; without one its place stays free, so the counts of all rows line up. */
  readonly toggle?: ReactNode;
}
