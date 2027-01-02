import { CollectionPage } from "@/features/collection-management";
import { CollectionPoemsOrder } from "@/features/work-ordering";

// The two features never import each other: the route puts the ordering list into the page's slot.
export default function CollectionRoutePage({ params }: PageProps<"/account/poems/collections/[collectionId]">) {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-block px-page-x py-page-y">
      <CollectionPage
        collectionId={params.then(({ collectionId }) => collectionId)}
        renderPoems={(collection) => <CollectionPoemsOrder collection={collection} />}
      />
    </main>
  );
}
