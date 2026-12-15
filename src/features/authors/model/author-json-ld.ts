import { DESCRIPTION_MAX_LENGTH, toCanonicalUrl, toPlainTextExcerpt, type JsonLdNode } from "@/shared/lib/seo";

import type { PublicAuthor } from "./author.types";
import { authorPagePath } from "./author-page-path";
import { fullName } from "./full-name";

/** The author's about text as plain text, or `undefined` when they wrote none (so the property is left out). */
function toAboutDescription(about: string | null): string | undefined {
  if (about === null) return undefined;

  const excerpt = toPlainTextExcerpt(about, DESCRIPTION_MAX_LENGTH);
  return excerpt === "" ? undefined : excerpt;
}

/**
 * A public author page's `ProfilePage`, whose main entity is the `Person`. The description and the image are
 * left out when the author has no about text or no photo (web-vitals-and-search-visibility D5).
 */
export function buildAuthorJsonLd(author: PublicAuthor): JsonLdNode {
  const url = toCanonicalUrl(authorPagePath(author.id));
  const person: JsonLdNode = {
    "@type": "Person",
    name: fullName(author),
    url,
    description: toAboutDescription(author.about),
    image: author.photoUrl ?? undefined,
  };

  return { "@type": "ProfilePage", url, mainEntity: person };
}
