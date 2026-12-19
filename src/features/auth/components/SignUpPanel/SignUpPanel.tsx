import { isEmailDeliveryEnabled } from "@/shared/lib/email";

import { SignUpForm } from "../SignUpForm/SignUpForm";

/** The `/signup` email form, or nothing when the site cannot send its confirmation letter. */
export function SignUpPanel() {
  if (!isEmailDeliveryEnabled()) return null;
  return <SignUpForm />;
}
