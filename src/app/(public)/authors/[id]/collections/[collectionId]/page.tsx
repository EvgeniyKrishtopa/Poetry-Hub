import { AddToViolationsControl, AdminDeleteControl } from "@/features/admin";
import { authorPagePath } from "@/features/authors";
import { PublicCollectionPage, getPublicCollectionPageMetadata } from "@/features/collections";
import { STACKED_ROW_CLASS } from "@/shared/ui";

export async function generateMetadata({ params }: PageProps<"/authors/[id]/collections/[collectionId]">) {
  const { id, collectionId } = await params;
  return getPublicCollectionPageMetadata(id, collectionId);
}

export default function CollectionRoutePage({ params }: PageProps<"/authors/[id]/collections/[collectionId]">) {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-block px-page-x py-page-y">
      <PublicCollectionPage
        authorId={params.then(({ id }) => id)}
        collectionId={params.then(({ collectionId }) => collectionId)}
        renderModeration={(target) => (
          <div className={`flex flex-wrap items-end gap-3 ${STACKED_ROW_CLASS}`}>
            <AddToViolationsControl
              authorId={target.authorId}
              authorName={target.authorName}
              content={{ kind: "collection", id: target.id, title: target.title }}
            />
            <AdminDeleteControl
              kind="collection"
              id={target.id}
              title={target.title}
              authorId={target.authorId}
              redirectHref={authorPagePath(target.authorId)}
            />
          </div>
        )}
      />
    </main>
  );
}
