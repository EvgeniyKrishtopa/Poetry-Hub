import { redirect } from "next/navigation";
import { Suspense } from "react";

import { SIGN_IN_PATH } from "@/shared/config/account-paths";
import { isEmailDeliveryEnabled } from "@/shared/lib/email";

import { RESET_PASSWORD_PAGE_TITLE } from "../../model/auth-messages";
import { ResetPasswordContent } from "../ResetPasswordContent/ResetPasswordContent";

import type { ResetPasswordPageProps } from "./ResetPasswordPage.types";

/**
 * The `/reset-password` heading and its content inside their own `<Suspense>`: `status` and the session are
 * request-time data, awaited only inside the boundary (password-recovery design D4). With email delivery off no
 * recovery letter exists, so the page leads to `/login` before the boundary and nothing reads the session.
 */
export function ResetPasswordPage({ status }: ResetPasswordPageProps) {
  if (!isEmailDeliveryEnabled()) redirect(SIGN_IN_PATH);

  return (
    <>
      <h1 className="text-2xl font-semibold">{RESET_PASSWORD_PAGE_TITLE}</h1>
      <Suspense fallback={null}>
        <ResetPasswordContent status={status} />
      </Suspense>
    </>
  );
}
