import { CollectionPage } from "@/features/collection-management";

export default function CollectionRoutePage({ params }: PageProps<"/account/poems/collections/[collectionId]">) {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-block px-page-x py-page-y">
      <CollectionPage collectionId={params.then(({ collectionId }) => collectionId)} />
    </main>
  );
}
