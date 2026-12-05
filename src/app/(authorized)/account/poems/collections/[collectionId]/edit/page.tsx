import { EditCollectionPage } from "@/features/collection-management";

export default function EditCollectionRoutePage({ params }: PageProps<"/account/poems/collections/[collectionId]/edit">) {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-block px-page-x py-page-y">
      <EditCollectionPage collectionId={params.then(({ collectionId }) => collectionId)} />
    </main>
  );
}
