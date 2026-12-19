import { GoogleSignInPanel, SignUpPanel, getSignupPageMetadata } from "@/features/auth";
import { isEmailDeliveryEnabled } from "@/shared/lib/email";

export const metadata = getSignupPageMetadata();

export default function SignUpPage({ searchParams }: PageProps<"/signup">) {
  const error = searchParams.then((params) => params.error);

  // Google alone has no form to align with, so the column is centred (email-delivery-flag design D3).
  const alignment = isEmailDeliveryEnabled() ? "" : " text-center";

  return (
    <main className="mx-auto flex w-full max-w-measure-text flex-1 flex-col px-page-x py-page-y">
      {/* The narrow form stands in the middle of the page (layout-consistency FR-6). */}
      <div className={`mx-auto flex w-full max-w-sm flex-col gap-stack${alignment}`}>
        <h1 className="text-2xl font-semibold">Регистрация</h1>
        <SignUpPanel />
        <GoogleSignInPanel from="sign-up" error={error} />
      </div>
    </main>
  );
}
