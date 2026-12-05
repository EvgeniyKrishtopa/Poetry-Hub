import { OwnPoemPage } from "@/features/poem-management";

export default function OwnPoemRoutePage({ params }: PageProps<"/account/poems/[poemId]">) {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-block px-page-x py-page-y">
      <OwnPoemPage poemId={params.then(({ poemId }) => poemId)} />
    </main>
  );
}
