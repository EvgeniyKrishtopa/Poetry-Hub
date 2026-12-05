import { EditPoemPage } from "@/features/poem-management";

export default function EditPoemRoutePage({ params }: PageProps<"/account/poems/[poemId]/edit">) {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-block px-page-x py-page-y">
      <EditPoemPage poemId={params.then(({ poemId }) => poemId)} />
    </main>
  );
}
