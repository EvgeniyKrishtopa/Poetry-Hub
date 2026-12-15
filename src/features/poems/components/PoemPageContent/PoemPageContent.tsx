import { notFound } from "next/navigation";

import { authorPagePath, getPublicAuthorName } from "@/features/authors";
import { JsonLd } from "@/shared/lib/seo";

import { getAuthorPoem } from "../../dal/author-poems";
import { getPoemGenreName } from "../../dal/poem-genres";
import { buildPoemJsonLd } from "../../model/poem-json-ld";
import { PoemArticle } from "../PoemArticle/PoemArticle";

import type { PoemPageContentProps } from "./PoemPageContent.types";

/** Checks the author, then reads the poem and renders its article, inside `PoemPage`'s Suspense boundary. */
export async function PoemPageContent({ authorId, poemId, renderModeration }: PoemPageContentProps) {
  const id = await authorId;
  const author = await getPublicAuthorName(id);

  if (!author.ok) {
    // Inside a streamed boundary this is a soft 404: the not-found UI with status 200.
    if (author.reason === "not-found") notFound();
    // The route's error.tsx shows the generic error screen; the authors DAL already logged the cause.
    throw new Error("Poem page unavailable");
  }

  const result = await getAuthorPoem(id, await poemId);
  if (!result.ok) {
    if (result.reason === "not-found") notFound();
    // The poems DAL already logged the cause.
    throw new Error("Poem page unavailable");
  }

  const { poem } = result;
  // The article reads the genre too; the list is one cache entry, so this costs no second request.
  const genre = await getPoemGenreName(poem.genreId);
  const jsonLd = buildPoemJsonLd({ poem, authorId: id, authorName: author.name, genre });
  const moderationControl = renderModeration
    ? renderModeration({ id: poem.id, title: poem.title, authorId: id, authorName: author.name })
    : null;

  // The JSON-LD sits here, not in `PoemArticle`: the owner's own poem page shares the article and carries none.
  return (
    <>
      <JsonLd data={jsonLd} />
      <PoemArticle poem={poem} author={{ name: author.name, href: authorPagePath(id) }} />
      {moderationControl}
    </>
  );
}
