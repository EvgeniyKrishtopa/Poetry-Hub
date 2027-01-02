import { CONTENT_LANG } from "@/shared/config/constants";

import { listAuthorPoems } from "../../dal/author-poems";
import { formatAuthorPoemsTotal } from "../../model/poems-messages";

import type { AuthorPoemsTotalProps } from "./AuthorPoemsTotal.types";

/**
 * The number of all the author's poems, in collections and free, above the author page's two sections. It needs only
 * the poems, in the read the sections share, so it stays when the collections can't be read. Nothing with no poems or
 * a failed read: the poems section says so itself.
 */
export async function AuthorPoemsTotal({ authorId }: AuthorPoemsTotalProps) {
  const id = await authorId;
  const result = await listAuthorPoems(id);
  if (!result.ok || result.poems.length === 0) return null;

  return (
    <p lang={CONTENT_LANG} className="text-sm text-muted">
      {formatAuthorPoemsTotal(result.poems.length)}
    </p>
  );
}
