import { AdminVerifyPage } from "@/features/admin";

export default function AdminVerifyRoutePage() {
  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col px-page-x py-page-y">
      {/* The narrow form starts at the column's left edge. */}
      <div className="flex w-full max-w-sm flex-col items-start gap-4">
        <AdminVerifyPage />
      </div>
    </main>
  );
}
