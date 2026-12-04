import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";

import { saveConsentAction } from "../../actions/cookie-consent.actions";
import type { ConsentChoice } from "../../model/consent-record";

/** Calls the save action. Only an explicit success counts: a server error, a rejected input or call do not. */
export async function submitConsent(choice: ConsentChoice): Promise<boolean> {
  try {
    const result = await saveConsentAction({ choice });
    return result.data?.ok === true;
  } catch (error) {
    reportRejectedCall("[cookie-consent] save call rejected", error);
    return false;
  }
}
