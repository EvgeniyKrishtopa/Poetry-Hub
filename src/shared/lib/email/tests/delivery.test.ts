// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";

import { isEmailDeliveryEnabled } from "../delivery";

const VARIABLE = "EMAIL_DELIVERY_ENABLED";

describe("isEmailDeliveryEnabled", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  // implements FR-1 of email-delivery-flag
  it("is off when the variable is unset", () => {
    vi.stubEnv(VARIABLE, undefined);

    expect(isEmailDeliveryEnabled()).toBe(false);
  });

  // implements FR-1 of email-delivery-flag
  it.each(["1", "TRUE", "", "false", " true"])("is off for %j", (value) => {
    vi.stubEnv(VARIABLE, value);

    expect(isEmailDeliveryEnabled()).toBe(false);
  });

  // implements FR-1 of email-delivery-flag
  it("is on for exactly true", () => {
    vi.stubEnv(VARIABLE, "true");

    expect(isEmailDeliveryEnabled()).toBe(true);
  });
});
