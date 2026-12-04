import { Suspense, type ReactElement } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";

import { CookieConsent } from "../../components/CookieConsent/CookieConsent";
import { CookieConsentContent } from "../../components/CookieConsent/CookieConsentContent";
import { CookieConsentPanel } from "../../components/CookieConsentPanel/CookieConsentPanel";
import { readConsent } from "../../dal/consent-cookie";
import { CONSENT_VERSION } from "../../model/cookie-consent.constants";

vi.mock("../../dal/consent-cookie", () => ({ readConsent: vi.fn() }));
vi.mock("../../actions/cookie-consent.actions", () => ({ saveConsentAction: vi.fn() }));

afterEach(() => vi.resetAllMocks());

describe("CookieConsent", () => {
  // implements NFR-3 of add-cookie-consent
  it("reads the answer inside its own Suspense boundary with an empty fallback", () => {
    const element = CookieConsent() as ReactElement<{ fallback: unknown; children: ReactElement }>;

    expect(element.type).toBe(Suspense);
    expect(element.props.fallback).toBeNull();
    expect(element.props.children.type).toBe(CookieConsentContent);
    expect(readConsent).not.toHaveBeenCalled();
  });
});

describe("CookieConsentContent", () => {
  // implements FR-1, FR-3 of add-cookie-consent
  it("renders the panel for a request with no valid answer", async () => {
    vi.mocked(readConsent).mockResolvedValue(null);

    const element = await CookieConsentContent();

    expect(element?.type).toBe(CookieConsentPanel);
  });

  // implements FR-1 of add-cookie-consent
  it.each([true, false])("renders nothing once answered (analytics: %s)", async (analytics) => {
    vi.mocked(readConsent).mockResolvedValue({ version: CONSENT_VERSION, analytics, decidedAt: "2026-12-04T10:20:30Z" });

    expect(await CookieConsentContent()).toBeNull();
  });
});
