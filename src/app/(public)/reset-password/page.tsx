import { getResetPasswordPageMetadata, RESET_STATUS_PARAM, ResetPasswordPage } from "@/features/auth";

export const metadata = getResetPasswordPageMetadata();

export default function ResetPasswordRoute({ searchParams }: PageProps<"/reset-password">) {
  const status = searchParams.then((params) => params[RESET_STATUS_PARAM]);

  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col px-page-x py-page-y">
      {/* The narrow form starts at the column's left edge. */}
      <div className="flex w-full max-w-sm flex-col gap-stack">
        <ResetPasswordPage status={status} />
      </div>
    </main>
  );
}
