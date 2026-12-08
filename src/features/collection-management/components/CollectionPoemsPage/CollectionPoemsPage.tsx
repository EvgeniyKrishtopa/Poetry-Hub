import { Suspense } from "react";

import { CONTENT_LANG } from "@/shared/config/constants";

import { COLLECTION_POEMS_PAGE_COPY } from "../../model/collection-management-messages";
import { CollectionPoemsContent } from "../CollectionPoemsContent/CollectionPoemsContent";
import { CollectionPoemsSkeleton } from "../CollectionPoemsSkeleton/CollectionPoemsSkeleton";

import type { CollectionPoemsPageProps } from "./CollectionPoemsPage.types";

/** `/account/poems/collections/<id>/poems`: the heading in the static shell, the content in Suspense (add-poems-to-collections D5). */
export function CollectionPoemsPage({ collectionId }: CollectionPoemsPageProps) {
  return (
    <div lang={CONTENT_LANG} className="flex flex-col gap-block">
      <h1 className="text-page-title font-bold tracking-tight">{COLLECTION_POEMS_PAGE_COPY.heading}</h1>
      <Suspense fallback={<CollectionPoemsSkeleton />}>
        <CollectionPoemsContent collectionId={collectionId} />
      </Suspense>
    </div>
  );
}
