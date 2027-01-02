import { AddToHomeControl, AddToViolationsControl, AdminActionNotice } from "@/features/admin";
import { AuthorPage, getAuthorPageMetadata } from "@/features/authors";
import { PublicCollectionsSection } from "@/features/collections";
import { AuthorPoemsEntry, AuthorPoemsTotal } from "@/features/poems";

export async function generateMetadata({ params }: PageProps<"/authors/[id]">) {
  const { id } = await params;
  return getAuthorPageMetadata(id);
}

export default function AuthorRoutePage({ params }: PageProps<"/authors/[id]">) {
  const id = params.then(({ id }) => id);

  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-block px-page-x py-page-y">
      <AuthorPage
        id={id}
        poems={
          <>
            <AuthorPoemsTotal authorId={id} />
            <PublicCollectionsSection authorId={id} />
            <AuthorPoemsEntry authorId={id} />
          </>
        }
        renderModeration={(target) => (
          <>
            <AdminActionNotice />
            <AddToViolationsControl authorId={target.authorId} authorName={target.authorName} />
            <AddToHomeControl kind="author" id={target.authorId} />
          </>
        )}
      />
    </main>
  );
}
