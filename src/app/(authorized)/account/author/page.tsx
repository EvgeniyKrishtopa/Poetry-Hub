import { AuthorEditorPanel } from "@/features/authors";

export default function AccountAuthorPage() {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-block px-page-x py-page-y">
      <AuthorEditorPanel />
    </main>
  );
}
