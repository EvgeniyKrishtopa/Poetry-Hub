import { authorPagePath } from "@/features/authors";
import { CONTENT_LANG } from "@/shared/config/constants";
import { toCanonicalUrl, type JsonLdNode } from "@/shared/lib/seo";

import { authorPoemPath } from "./poem-paths";
import type { PoemJsonLdInput } from "./poem.types";

/**
 * A public poem's `CreativeWork` (schema.org has no poem type). The poem's text is not repeated: the page shows
 * it, and a copy here would only double what a crawler reads. Genre and image are left out when the poem has
 * none (web-vitals-and-search-visibility D5).
 */
export function buildPoemJsonLd({ poem, authorId, authorName, genre }: PoemJsonLdInput): JsonLdNode {
  const author: JsonLdNode = {
    "@type": "Person",
    name: authorName,
    url: toCanonicalUrl(authorPagePath(authorId)),
  };

  return {
    "@type": "CreativeWork",
    name: poem.title,
    url: toCanonicalUrl(authorPoemPath(authorId, poem.id)),
    author,
    datePublished: poem.publishedAt,
    dateModified: poem.modifiedAt,
    inLanguage: CONTENT_LANG,
    genre: genre.kind === "named" ? genre.name : undefined,
    image: poem.illustrationUrl ?? undefined,
  };
}
