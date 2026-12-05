import { CollectionPoemsPage } from "@/features/collection-management";

export default function CollectionPoemsRoutePage({ params }: PageProps<"/account/poems/collections/[collectionId]/poems">) {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-block px-page-x py-page-y">
      <CollectionPoemsPage collectionId={params.then(({ collectionId }) => collectionId)} />
    </main>
  );
}
