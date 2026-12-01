// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { reportServerFailure } from "@/shared/lib/error-reporting";
import { sendTelegramMessage } from "@/shared/lib/telegram";
import { verifyTurnstileToken } from "@/shared/lib/turnstile";

import { sendContactMessageAction } from "../../actions/contact.actions";

vi.mock("@/shared/lib/error-reporting", () => ({ reportServerFailure: vi.fn(), reportServerError: vi.fn() }));
vi.mock("@/shared/lib/telegram", () => ({ sendTelegramMessage: vi.fn() }));
vi.mock("@/shared/lib/turnstile", () => ({ verifyTurnstileToken: vi.fn() }));

const INPUT = { name: "Reader", email: "reader@example.com", message: "A message long enough to send.", captchaToken: "t" };

beforeEach(() => {
  vi.mocked(verifyTurnstileToken).mockResolvedValue({ ok: true });
  vi.spyOn(console, "warn").mockImplementation(() => {});
});

afterEach(() => {
  vi.clearAllMocks();
  vi.restoreAllMocks();
});

// implements FR-19 of pre-deploy-security-hardening: an external service fails
describe("sendContactMessageAction reaches the error tracker", () => {
  it("reports a Telegram refusal once, with the reason and status and no submitted value", async () => {
    vi.mocked(sendTelegramMessage).mockResolvedValue({ ok: false, reason: "http", status: 401 });

    await sendContactMessageAction(INPUT);

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[contact] send failed: reason=http status=401");
  });

  it("reports an unreachable verifier once", async () => {
    vi.mocked(verifyTurnstileToken).mockResolvedValue({ ok: false, reason: "network" });

    await sendContactMessageAction(INPUT);

    expect(reportServerFailure).toHaveBeenCalledExactlyOnceWith("[contact] captcha not checked: reason=network");
  });

  it("reports nothing for a rejected captcha", async () => {
    vi.mocked(verifyTurnstileToken).mockResolvedValue({ ok: false, reason: "rejected" });

    await sendContactMessageAction(INPUT);

    expect(reportServerFailure).not.toHaveBeenCalled();
  });
});
