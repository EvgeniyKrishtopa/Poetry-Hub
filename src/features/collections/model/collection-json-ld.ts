import { authorPagePath } from "@/features/authors";
import { authorPoemPath } from "@/features/poems";
import { toCanonicalUrl, type JsonLdNode } from "@/shared/lib/seo";

import { publicCollectionPath } from "./public-collection-paths";
import type { PublicCollectionJsonLdInput } from "./public-collections.types";

/**
 * A public collection's `CollectionPage`: its author and each shown poem's name and address. The description is
 * left out when the collection has none (web-vitals-and-search-visibility D5).
 */
export function buildCollectionJsonLd({ collection, authorId, authorName }: PublicCollectionJsonLdInput): JsonLdNode {
  const author: JsonLdNode = {
    "@type": "Person",
    name: authorName,
    url: toCanonicalUrl(authorPagePath(authorId)),
  };
  const parts = collection.poems.map(
    (poem): JsonLdNode => ({
      "@type": "CreativeWork",
      name: poem.title,
      url: toCanonicalUrl(authorPoemPath(authorId, poem.id)),
    }),
  );

  return {
    "@type": "CollectionPage",
    name: collection.title,
    url: toCanonicalUrl(publicCollectionPath(authorId, collection.id)),
    author,
    description: collection.description ?? undefined,
    hasPart: parts,
  };
}
