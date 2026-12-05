import { UserModerationPage } from "@/features/admin";

export default function AdminRoutePage({ searchParams }: PageProps<"/admin">) {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col items-start gap-block px-page-x py-page-y">
      <UserModerationPage query={searchParams} />
    </main>
  );
}
