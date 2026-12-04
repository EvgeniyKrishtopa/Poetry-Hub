// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportServerError } from "@/shared/lib/error-reporting";

import { resetConsentAction, saveConsentAction } from "../../actions/cookie-consent.actions";
import { removeConsent, writeConsent } from "../../dal/consent-cookie";
import { CONSENT_CHOICE, CONSENT_VERSION } from "../../model/cookie-consent.constants";
import { COOKIE_CONSENT_COPY } from "../../model/cookie-consent-messages";

vi.mock("../../dal/consent-cookie", () => ({ writeConsent: vi.fn(), removeConsent: vi.fn() }));
vi.mock("@/shared/lib/error-reporting", () => ({ reportServerError: vi.fn() }));

const NOW = new Date("2026-12-04T10:20:30.400Z");

describe("cookie consent actions", () => {
  beforeEach(() => {
    vi.useFakeTimers({ now: NOW });
    vi.spyOn(console, "error").mockImplementation(() => {});
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.resetAllMocks();
    vi.restoreAllMocks();
  });

  // implements FR-2, NFR-1 of add-cookie-consent
  it.each([
    [CONSENT_CHOICE.all, true],
    [CONSENT_CHOICE.necessary, false],
  ])("stores the answer for the choice %s", async (choice, analytics) => {
    const result = await saveConsentAction({ choice });

    expect(result.data).toStrictEqual({ ok: true });
    expect(writeConsent).toHaveBeenCalledWith({ version: CONSENT_VERSION, analytics, decidedAt: NOW.toISOString() });
  });

  // implements NFR-1 of add-cookie-consent
  it("rejects an unknown choice without writing a cookie or reporting it", async () => {
    const result = await saveConsentAction({ choice: "analytics" as typeof CONSENT_CHOICE.all });

    expect(result.validationErrors).toBeDefined();
    expect(result.data).toBeUndefined();
    expect(writeConsent).not.toHaveBeenCalled();
    expect(reportServerError).not.toHaveBeenCalled();
  });

  // implements FR-4 of add-cookie-consent
  it("removes the stored answer on reset", async () => {
    const result = await resetConsentAction();

    expect(result.data).toStrictEqual({ ok: true });
    expect(removeConsent).toHaveBeenCalledTimes(1);
  });

  // implements FR-5 of add-cookie-consent
  it("answers an unexpected throw with the generic message and reports it", async () => {
    const failure = new Error("store is read-only");
    vi.mocked(removeConsent).mockRejectedValue(failure);

    const result = await resetConsentAction();

    expect(result.serverError).toBe(COOKIE_CONSENT_COPY.saveFailed);
    expect(result.data).toBeUndefined();
    expect(reportServerError).toHaveBeenCalledWith(failure);
  });
});
