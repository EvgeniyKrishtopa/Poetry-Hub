import { afterEach, describe, expect, it, vi } from "vitest";

import { reportRejectedCall } from "@/shared/lib/error-reporting/report-rejected-call";

import { sendContactMessageAction } from "../../actions/contact.actions";
import { submitContact } from "../../components/ContactForm/submit-contact";
import { CONTACT_STATUS, HONEYPOT_FIELD } from "../../model/contact.constants";

vi.mock("@/shared/lib/error-reporting/report-rejected-call", () => ({ reportRejectedCall: vi.fn() }));
vi.mock("../../actions/contact.actions", () => ({ sendContactMessageAction: vi.fn() }));

const LOST = new TypeError("Failed to fetch");

function contactForm(): FormData {
  const formData = new FormData();
  formData.set("name", "Anna");
  formData.set("email", "anna.lis@example.com");
  formData.set("message", "Hello");
  return formData;
}

afterEach(() => vi.clearAllMocks());

describe("submitContact", () => {
  // implements FR-19, NFR-2 of pre-deploy-security-hardening: one report, with none of the form's values
  it("reports a rejected call once", async () => {
    vi.mocked(sendContactMessageAction).mockRejectedValue(LOST);

    const emptyValues = { name: "", email: "", message: "", [HONEYPOT_FIELD]: "" };
    const previous = { status: CONTACT_STATUS.idle, values: emptyValues };

    const state = await submitContact(previous, contactForm(), "token");

    expect(state.status).toBe(CONTACT_STATUS.failed);
    expect(reportRejectedCall).toHaveBeenCalledExactlyOnceWith(
      "[contact] action call rejected: TypeError (online: true)",
      LOST,
    );
  });
});
