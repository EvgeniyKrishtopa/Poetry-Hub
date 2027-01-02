import { ChevronDown } from "lucide-react";

import { collectionToggleLabel } from "../../model/work-ordering-messages";

import styles from "./CollectionToggle.module.css";
import type { CollectionToggleProps } from "./CollectionToggle.types";

/** The arrow button that opens and closes a collection's poems. It never disables: reading needs no connection. */
export function CollectionToggle({ collectionId, collectionTitle, isOpen, onToggle }: CollectionToggleProps) {
  return (
    <button
      type="button"
      data-collection-toggle={collectionId}
      aria-expanded={isOpen}
      aria-label={collectionToggleLabel(collectionTitle)}
      className={styles.toggle}
      onClick={onToggle}
    >
      <ChevronDown aria-hidden="true" className={`${styles.arrow} size-5`} />
    </button>
  );
}
