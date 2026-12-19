import { Suspense } from "react";

import { isEmailDeliveryEnabled } from "@/shared/lib/email";

import { SessionExpiredNotice } from "../SessionExpiredNotice/SessionExpiredNotice";
import { SignInForm } from "../SignInForm/SignInForm";
import { SignInFormWithError } from "../SignInFormWithError/SignInFormWithError";

import type { SignInPanelProps } from "./SignInPanel.types";

/**
 * The `/login` sign-in form. `error` is request-time data under Cache Components, so it is awaited
 * only inside the Suspense boundary. The fallback is the same form without the alert, so the static
 * shell already holds a usable form. The session-expired notice sits outside the boundary: it reads a
 * client store, which is empty on the server, so it renders only after a client-side navigation.
 * With email delivery off only that notice is left: no password form and no email-link alert.
 */
export function SignInPanel({ error }: SignInPanelProps) {
  if (!isEmailDeliveryEnabled()) return <SessionExpiredNotice />;

  return (
    <>
      <SessionExpiredNotice />
      <Suspense fallback={<SignInForm />}>
        <SignInFormWithError error={error} />
      </Suspense>
    </>
  );
}
