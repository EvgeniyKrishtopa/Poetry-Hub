import type { BoardCollection } from "../../model/work-ordering.types";

export interface CollectionPoemsOrderProps {
  /** The collection with its stored poems: the list starts from them and returns to them after a refusal. */
  readonly collection: BoardCollection;
}
