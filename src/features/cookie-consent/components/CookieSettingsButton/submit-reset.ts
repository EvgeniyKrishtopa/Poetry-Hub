import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";

import { resetConsentAction } from "../../actions/cookie-consent.actions";

/** Calls the reset action. Only an explicit success counts: a server error or a rejected call does not. */
export async function submitReset(): Promise<boolean> {
  try {
    const result = await resetConsentAction();
    return result.data?.ok === true;
  } catch (error) {
    reportRejectedCall("[cookie-consent] reset call rejected", error);
    return false;
  }
}
