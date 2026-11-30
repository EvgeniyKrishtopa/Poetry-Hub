// @vitest-environment node
import { describe, expect, it } from "vitest";

import { maskErrorMessage } from "../mask-error-message";

const MAX_LENGTH = 500;

describe("maskErrorMessage", () => {
  // implements FR-12, NFR-2 of pre-deploy-security-hardening: message holding reader data
  it.each([
    ["an email address", "no user reader.one+x@example.test found", "no user [email] found"],
    ["a query string", "fetch /auth/confirm?token_hash=abc&type=email failed", "fetch /auth/confirm[params] failed"],
    ["a fragment", "bad address /login#access_token=abc", "bad address /login[params]"],
    ["a JWT", "rejected eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0", "rejected [id].[id]"],
    ["a user id", "no row for 8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b", "no row for [id]"],
    ["an IPv4 address", "refused 203.0.113.7", "refused [ip]"],
    ["an IPv6 address", "refused 2001:db8:85a3:0:0:8a2e:370:7334", "refused [ip]"],
    ["double-quoted input", `Unexpected token in "my secret poem" at 3`, `Unexpected token in "[text]" at 3`],
    ["a «» quotation", "title «Моё» is taken", "title «[text]» is taken"],
    ["Russian text", "cannot save Я помню чудное мгновенье, ok", "cannot save [text], ok"],
  ])("masks %s", (_case, message, masked) => {
    expect(maskErrorMessage(message)).toBe(masked);
  });

  // implements FR-12 of pre-deploy-security-hardening: what makes a report useful stays
  it.each([
    "Cannot read properties of undefined (reading 'title')",
    "relation poems does not exist",
    "Maximum update depth exceeded",
    "Failed to fetch https://example.test/api/revalidate",
  ])("keeps %s", (message) => {
    expect(maskErrorMessage(message)).toBe(message);
  });

  // implements FR-12 of pre-deploy-security-hardening
  it("cuts a long message to 500 characters", () => {
    const long = "word ".repeat(MAX_LENGTH);

    expect(maskErrorMessage(long)).toHaveLength(MAX_LENGTH);
  });

  // implements NFR-2 of pre-deploy-security-hardening: a value split by the first cut is not sent in part
  it("drops the word a very long input is cut in, so half an address never passes", () => {
    // One long id that masks to a few characters, so the text around the 5000-character cut would reach the output.
    const longId = "a1".repeat(2495);
    const message = `${longId} reader@example.test`;

    expect(maskErrorMessage(message)).toBe("[id] ");
  });
});
