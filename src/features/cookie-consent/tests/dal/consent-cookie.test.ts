// @vitest-environment node
import { cookies } from "next/headers";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readConsent, removeConsent, writeConsent } from "../../dal/consent-cookie";
import type { ConsentRecord } from "../../model/consent-record";
import { CONSENT_COOKIE_NAME, CONSENT_VERSION } from "../../model/cookie-consent.constants";

vi.mock("next/headers", () => ({ cookies: vi.fn() }));

const RECORD: ConsentRecord = { version: CONSENT_VERSION, analytics: false, decidedAt: "2026-12-04T10:20:30.400Z" };
const LIFETIME_SECONDS = 180 * 24 * 60 * 60;

const store = { get: vi.fn(), set: vi.fn(), delete: vi.fn() };

describe("consent cookie", () => {
  beforeEach(() => {
    vi.mocked(cookies).mockResolvedValue(store as unknown as Awaited<ReturnType<typeof cookies>>);
  });

  afterEach(() => {
    vi.resetAllMocks();
    vi.unstubAllEnvs();
  });

  // implements FR-3 of add-cookie-consent
  it("reads the stored answer from the consent cookie", async () => {
    store.get.mockReturnValue({ value: JSON.stringify(RECORD) });

    const consent = await readConsent();

    expect(consent).toStrictEqual(RECORD);
    expect(store.get).toHaveBeenCalledWith(CONSENT_COOKIE_NAME);
  });

  it.each([undefined, { value: "" }])("reads the cookie %j as no answer", async (cookie) => {
    store.get.mockReturnValue(cookie);

    const consent = await readConsent();

    expect(consent).toBeNull();
  });

  // implements FR-2, NFR-1 of add-cookie-consent
  it.each([
    ["production", true],
    ["development", false],
  ])("writes the answer for 180 days with its attributes in %s", async (environment, secure) => {
    vi.stubEnv("NODE_ENV", environment);

    await writeConsent(RECORD);

    expect(store.set).toHaveBeenCalledTimes(1);
    expect(store.set).toHaveBeenCalledWith("cookie_consent", JSON.stringify(RECORD), {
      httpOnly: true,
      sameSite: "lax",
      path: "/",
      secure,
      maxAge: LIFETIME_SECONDS,
    });
  });

  // implements FR-4 of add-cookie-consent
  it("removes the consent cookie", async () => {
    await removeConsent();

    expect(store.delete).toHaveBeenCalledWith(CONSENT_COOKIE_NAME);
  });
});
