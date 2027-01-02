import type { ReactNode } from "react";

export interface CollectionPoemListProps {
  /** False for an empty collection: no heading, and no section for a screen reader. */
  readonly hasPoems: boolean;
  /** The list itself; it may render nothing. */
  readonly children: ReactNode;
}
