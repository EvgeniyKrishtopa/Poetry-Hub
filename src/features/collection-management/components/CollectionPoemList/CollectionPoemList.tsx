import { COLLECTION_POEMS_ON_PAGE_COPY } from "../../model/collection-management-messages";

import type { CollectionPoemListProps } from "./CollectionPoemList.types";

// One list per collection page.
const HEADING_ID = "collection-poems-heading";

/**
 * The level-2 heading and, under it, the list the page was given. The wrapper stays in place without poems, so the list
 * keeps its state when a refresh finds the collection emptied in another tab (design D7). With nothing inside it is
 * hidden, because an empty child would still take the page's gap.
 */
export function CollectionPoemList({ hasPoems, children }: CollectionPoemListProps) {
  return (
    <section aria-labelledby={hasPoems ? HEADING_ID : undefined} className="flex flex-col gap-4 empty:hidden">
      {hasPoems && (
        <h2 id={HEADING_ID} className="text-2xl font-semibold tracking-[-0.01em]">
          {COLLECTION_POEMS_ON_PAGE_COPY.poemsHeading}
        </h2>
      )}
      {children}
    </section>
  );
}
