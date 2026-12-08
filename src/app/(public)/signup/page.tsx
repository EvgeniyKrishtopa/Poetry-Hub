import { GoogleSignInPanel, SignUpForm, getSignupPageMetadata } from "@/features/auth";

export const metadata = getSignupPageMetadata();

export default function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const error = searchParams.then((params) => params.error);

  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col px-page-x py-page-y">
      {/* The narrow form stands in the middle of the page (layout-consistency FR-6). */}
      <div className="mx-auto flex w-full max-w-sm flex-col gap-stack">
        <h1 className="text-2xl font-semibold">Регистрация</h1>
        <SignUpForm />
        <GoogleSignInPanel from="sign-up" error={error} />
      </div>
    </main>
  );
}
