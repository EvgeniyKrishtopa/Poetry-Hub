import type { ReactNode } from "react";

import type { CollectionPoemsTarget } from "../../model/collection-management.types";

export interface CollectionPageProps {
  /** The route's param, awaited inside the boundary. */
  readonly collectionId: Promise<string>;
  /**
   * The list of the collection's poems, composed by the route so this feature doesn't know who orders them. Called
   * also when the collection holds no poem: the list may still have to say why its last move was refused.
   */
  readonly renderPoems: (target: CollectionPoemsTarget) => ReactNode;
}
