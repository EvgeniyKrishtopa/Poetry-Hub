import { getPublicAuthorName, type PublicAuthorNameResult } from "@/features/authors";
import { getOwnCollectionTitle, type OwnCollectionTitleResult } from "@/features/collection-management";
import { getPublicCollection, type PublicCollectionResult } from "@/features/collections";
import { getOwnPoemTitle, type OwnPoemTitleResult } from "@/features/poem-management";
import { getAuthorPoem, type AuthorPoemResult } from "@/features/poems";
import { JsonLd } from "@/shared/lib/seo";

import type { RouteMatch } from "../../model/breadcrumb.types";
import { buildBreadcrumbJsonLd } from "../../model/breadcrumb-json-ld";
import { buildTrail } from "../../model/build-trail";
import { matchRoute } from "../../model/match-route";
import { BreadcrumbsView } from "../BreadcrumbsView/BreadcrumbsView";

import type { BreadcrumbsLoaderProps } from "./BreadcrumbsLoader.types";

interface TrailReads {
  readonly authorName?: PublicAuthorNameResult;
  readonly poem?: AuthorPoemResult;
  readonly ownPoemTitle?: OwnPoemTitleResult;
  readonly ownCollectionTitle?: OwnCollectionTitleResult;
  readonly publicCollection?: PublicCollectionResult;
}

/**
 * The reads a match needs: the author name on the author page, and on a poem or public collection page the
 * poem or collection too, in parallel; the owner's poem or collection title on the owner's pages. Every read
 * is memoized per request, so the page shares them (FR-12, design D10). The title reads never redirect. The
 * trail can still render for a signed-out request (on sign-out), so they check the session and read nothing then.
 */
async function readForMatch(match: RouteMatch): Promise<TrailReads> {
  switch (match.kind) {
    case "author":
      return { authorName: await getPublicAuthorName(match.id) };
    case "author-poem": {
      const [authorName, poem] = await Promise.all([
        getPublicAuthorName(match.authorId),
        getAuthorPoem(match.authorId, match.poemId),
      ]);
      return { authorName, poem };
    }
    case "author-collection": {
      const [authorName, publicCollection] = await Promise.all([
        getPublicAuthorName(match.authorId),
        getPublicCollection(match.authorId, match.collectionId),
      ]);
      return { authorName, publicCollection };
    }
    case "own-poem":
    case "own-poem-edit":
      return { ownPoemTitle: await getOwnPoemTitle(match.poemId) };
    case "own-collection":
    case "own-collection-edit":
    case "own-collection-poems":
      return { ownCollectionTitle: await getOwnCollectionTitle(match.collectionId) };
    default:
      return {};
  }
}

/**
 * Awaits the segments, reads what the matched page needs, renders the view or nothing. With `withJsonLd`, a shown
 * trail also gets its `BreadcrumbList`: a trail that is not shown, as on a 404, has none either.
 */
export async function BreadcrumbsLoader({ segments, withJsonLd = false }: BreadcrumbsLoaderProps) {
  const match = matchRoute(await segments);
  const { authorName, poem, ownPoemTitle, ownCollectionTitle, publicCollection } = await readForMatch(match);
  const trail = buildTrail(match, authorName, poem, ownPoemTitle, ownCollectionTitle, publicCollection);

  if (trail.kind === "none") return null;
  if (!withJsonLd) return <BreadcrumbsView items={trail.items} />;

  const jsonLd = buildBreadcrumbJsonLd(trail.items);
  return (
    <>
      <BreadcrumbsView items={trail.items} />
      <JsonLd data={jsonLd} />
    </>
  );
}
