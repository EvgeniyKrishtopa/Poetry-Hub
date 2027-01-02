import type { BoardPoem, PoemContainer } from "../../model/work-ordering.types";

export interface BoardPoemListProps {
  /** `flat` is the list of a collection's own page: no indent, no side line, and larger titles. */
  readonly variant?: "board" | "flat";
  readonly container: PoemContainer;
  readonly poems: readonly BoardPoem[];
  /** False for a closed collection: of its poems only the held one shows. The free poems are always open. */
  readonly isOpen: boolean;
  /** The poem held right now, if a poem is held: it is drawn lifted, and an empty list shows its drop area. */
  readonly heldPoemId: string | null;
  readonly handlesDisabled: boolean;
}
