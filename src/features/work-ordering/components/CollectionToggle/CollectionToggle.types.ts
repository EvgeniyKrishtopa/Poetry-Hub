export interface CollectionToggleProps {
  /** The button carries it, so focus can be put on it after a drop. */
  readonly collectionId: string;
  readonly collectionTitle: string;
  readonly isOpen: boolean;
  readonly onToggle: () => void;
}
