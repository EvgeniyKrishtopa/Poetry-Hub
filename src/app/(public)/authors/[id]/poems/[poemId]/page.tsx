import { AddToHomeControl, AddToViolationsControl, AdminDeleteControl } from "@/features/admin";
import { authorPagePath } from "@/features/authors";
import { PoemPage, getPoemPageMetadata } from "@/features/poems";
import { STACKED_ROW_CLASS } from "@/shared/ui";

export async function generateMetadata({ params }: PageProps<"/authors/[id]/poems/[poemId]">) {
  const { id, poemId } = await params;
  return getPoemPageMetadata(id, poemId);
}

export default function PoemRoutePage({ params }: PageProps<"/authors/[id]/poems/[poemId]">) {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-block px-page-x py-page-y">
      <PoemPage
        authorId={params.then(({ id }) => id)}
        poemId={params.then(({ poemId }) => poemId)}
        renderModeration={(target) => (
          <div className={`flex flex-wrap items-end gap-3 ${STACKED_ROW_CLASS}`}>
            <AddToViolationsControl
              authorId={target.authorId}
              authorName={target.authorName}
              content={{ kind: "poem", id: target.id, title: target.title }}
            />
            <AdminDeleteControl
              kind="poem"
              id={target.id}
              title={target.title}
              authorId={target.authorId}
              redirectHref={authorPagePath(target.authorId)}
            />
            <AddToHomeControl kind="poem" id={target.id} />
          </div>
        )}
      />
    </main>
  );
}
