import { AuthorDirectory, getAuthorsPageMetadata } from "@/features/authors";

export const metadata = getAuthorsPageMetadata();

export default function AuthorsPage() {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col gap-block px-page-x py-page-y">
      <AuthorDirectory />
    </main>
  );
}
