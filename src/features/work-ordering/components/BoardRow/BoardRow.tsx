import { GripVertical } from "lucide-react";
import Link from "next/link";

import styles from "./BoardRow.module.css";
import type { BoardRowProps } from "./BoardRow.types";

const ROW_CLASS = { collection: styles.collection, poem: styles.poem, flatPoem: styles.poem } as const;

// A collection's title takes the text face, because Prata has no bold weight.
const TITLE_CLASS = {
  collection: "text-lg font-bold",
  poem: "font-display text-base leading-6",
  flatPoem: "font-display text-lg",
} as const;

/**
 * One item of the board: its drag handle (a `button`, the only element that starts a drag) and the title, which stays
 * a link to its page, so dragging is never the only way to it (NFR-4). A collection adds its count and its button,
 * each a child of the row of its own, so the styles can place them by the screen's width.
 */
export function BoardRow({
  variant,
  itemId,
  title,
  href,
  handleLabel,
  isLifted,
  handleDisabled,
  activatorRef,
  attributes,
  listeners,
  countText,
  toggle,
}: BoardRowProps) {
  return (
    <div className={`${ROW_CLASS[variant]} ${isLifted ? styles.lifted : ""}`}>
      <button
        type="button"
        ref={activatorRef}
        data-handle={itemId}
        aria-label={handleLabel}
        disabled={handleDisabled}
        className={styles.handle}
        {...attributes}
        {...listeners}
      >
        <GripVertical aria-hidden="true" className="size-4" />
      </button>
      <Link href={href} className={`${styles.title} line-clamp-2 ${TITLE_CLASS[variant]}`}>
        {title}
      </Link>
      {countText !== undefined && <span className={`${styles.count} text-sm text-muted`}>{countText}</span>}
      {toggle}
    </div>
  );
}
