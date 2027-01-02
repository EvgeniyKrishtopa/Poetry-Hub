import Link from "next/link";

import { authorPoemPath } from "@/features/poems";
import { CONTENT_LANG } from "@/shared/config/constants";

import { listAuthorCollections } from "../../dal/public-collections";
import { publicCollectionPath } from "../../model/public-collection-paths";
import {
  formatCollectionPoemCount,
  getCollectionPoemsLabel,
  PUBLIC_COLLECTIONS_COPY,
} from "../../model/public-collections-messages";

import styles from "./PublicCollectionsSection.module.css";
import type { PublicCollectionsSectionProps } from "./PublicCollectionsSection.types";

const LINK_INTERACTION_CLASS =
  "line-clamp-2 w-fit text-foreground transition-colors duration-150 hover:text-title-hover focus-visible:text-title-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent";

// The text face, because Prata has no bold weight; the poems under it keep Prata.
const COLLECTION_TITLE_CLASS = `${styles.title} text-lg font-bold ${LINK_INTERACTION_CLASS}`;
const POEM_TITLE_CLASS = `font-display text-base leading-6 ${LINK_INTERACTION_CLASS}`;

/**
 * The author page's collections section: each visible collection as a closed row that opens its poems, the
 * unavailable text, or nothing (public-collections D6). Opening is the browser's own `details`, so the page needs no
 * client code for it. It reads no session, so every visitor sees the same section.
 */
export async function PublicCollectionsSection({ authorId }: PublicCollectionsSectionProps) {
  const id = await authorId;
  const result = await listAuthorCollections(id);

  if (!result.ok) {
    const showsUnavailableText = result.reason === "collections-unavailable" && result.hasCollectedPoems;
    if (!showsUnavailableText) return null;
  } else if (result.collections.length === 0) {
    return null;
  }

  return (
    <section lang={CONTENT_LANG} className="flex flex-col gap-4">
      <h2 className="text-2xl font-semibold tracking-[-0.01em]">{PUBLIC_COLLECTIONS_COPY.sectionHeading}</h2>
      {result.ok ? (
        <ul className={styles.list}>
          {result.collections.map((collection) => (
            <li key={collection.id} className={styles.collection}>
              <div className={styles.row}>
                <Link href={publicCollectionPath(id, collection.id)} className={COLLECTION_TITLE_CLASS}>
                  {collection.title}
                </Link>
                <span className={`${styles.count} text-sm text-muted`}>
                  {formatCollectionPoemCount(collection.poems.length)}
                </span>
              </div>
              {/* The title link stays outside `summary`: a link inside a button is unreliable for screen readers. */}
              <details className={styles.poems}>
                <summary className={styles.toggle}>
                  <span className="sr-only">{getCollectionPoemsLabel(collection.title)}</span>
                  {/* lucide's ChevronDown drawn here: its component would send client code to a page that has none. */}
                  <svg
                    viewBox="0 0 24 24"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    aria-hidden="true"
                    className={`${styles.arrow} size-5`}
                  >
                    <path d="m6 9 6 6 6-6" />
                  </svg>
                </summary>
                <ul className="mt-2 ml-1 flex flex-col gap-2 border-l border-border pl-4 sm:ml-3.5">
                  {collection.poems.map((poem) => (
                    <li key={poem.id}>
                      <Link href={authorPoemPath(id, poem.id)} className={POEM_TITLE_CLASS}>
                        {poem.title}
                      </Link>
                    </li>
                  ))}
                </ul>
              </details>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted">{PUBLIC_COLLECTIONS_COPY.sectionUnavailable}</p>
      )}
    </section>
  );
}
