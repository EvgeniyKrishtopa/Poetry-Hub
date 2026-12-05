import { GoogleSignInPanel, SignInPanel, getLoginPageMetadata } from "@/features/auth";

export const metadata = getLoginPageMetadata();

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  const error = searchParams.then((params) => params.error);

  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col px-page-x py-page-y">
      {/* The narrow form stands in the middle of the page (layout-consistency FR-6). */}
      <div className="mx-auto flex w-full max-w-sm flex-col gap-stack">
        <h1 className="text-2xl font-semibold">Вход</h1>
        <SignInPanel error={error} />
        <GoogleSignInPanel from="sign-in" error={error} />
      </div>
    </main>
  );
}
