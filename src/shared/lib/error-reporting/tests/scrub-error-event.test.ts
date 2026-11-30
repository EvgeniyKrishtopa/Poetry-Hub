// @vitest-environment node
import type { ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";

import { scrubErrorEvent } from "../scrub-error-event";

const EMAIL = "reader@example.com";
const TOKEN = "secret-token-hash";
const COOKIE = "sb-access-token=eyJhbGciOiJIUzI1NiJ9";
const CLIENT_IP = "203.0.113.7";
const SENSITIVE_VALUES = [EMAIL, TOKEN, COOKIE, CLIENT_IP];

const EVENT: ErrorEvent = {
  type: undefined,
  event_id: "event-1",
  timestamp: 1_800_000_000,
  level: "error",
  platform: "javascript",
  environment: "production",
  message: `failed for ${EMAIL}`,
  transaction: `GET /auth/confirm?token_hash=${TOKEN}`,
  user: { email: EMAIL, ip_address: CLIENT_IP },
  extra: { __serialized__: { email: EMAIL } },
  tags: { address: EMAIL },
  breadcrumbs: [{ message: `navigated for ${EMAIL}`, data: { to: `/x?token=${TOKEN}` } }],
  request: {
    url: `https://poetry.example/auth/confirm?token_hash=${TOKEN}#${TOKEN}`,
    method: "GET",
    cookies: { session: COOKIE },
    headers: { cookie: COOKIE, "x-forwarded-for": CLIENT_IP },
    data: { email: EMAIL },
    query_string: `token_hash=${TOKEN}`,
  },
  contexts: {
    runtime: { name: "node", version: "v24" },
    nextjs: { request_path: `/auth/confirm?token_hash=${TOKEN}` },
  },
  exception: {
    values: [
      {
        type: "TypeError",
        value: `upstream rejected ${EMAIL}`,
        mechanism: { type: "generic", handled: false, data: { target: EMAIL } },
        stacktrace: {
          frames: [
            {
              filename: `https://poetry.example/chunk.js?token=${TOKEN}`,
              abs_path: `https://poetry.example/chunk.js?token=${TOKEN}`,
              function: "save",
              lineno: 3,
              colno: 7,
              vars: { email: EMAIL },
              context_line: `const email = "${EMAIL}";`,
            },
          ],
        },
      },
    ],
  },
};

describe("scrubErrorEvent", () => {
  // implements FR-12, NFR-2 of pre-deploy-security-hardening: browser error with a token in the URL
  it("leaves no cookie, header, body, user or query string in the event", () => {
    const sent = JSON.stringify(scrubErrorEvent(EVENT));

    for (const value of SENSITIVE_VALUES) expect(sent).not.toContain(value);
  });

  // implements FR-12, NFR-2 of pre-deploy-security-hardening: Server Action throw, the message arrives masked
  it("sends the exception message with the address masked, and no other message", () => {
    const scrubbed = scrubErrorEvent(EVENT);

    expect(scrubbed.exception?.values?.[0]?.value).toBe("upstream rejected [email]");
    expect(scrubbed.message).toBeUndefined();
  });

  // implements FR-12 of pre-deploy-security-hardening: the error's name and stack stay
  it("keeps the error's name, its stack and the page address without the query", () => {
    const scrubbed = scrubErrorEvent(EVENT);

    expect(scrubbed.request).toEqual({ url: "https://poetry.example/auth/confirm", method: "GET" });
    expect(scrubbed.exception?.values?.[0]?.type).toBe("TypeError");
    expect(scrubbed.exception?.values?.[0]?.stacktrace?.frames?.[0]).toMatchObject({
      filename: "https://poetry.example/chunk.js",
      function: "save",
      lineno: 3,
      colno: 7,
    });
    expect(scrubbed.contexts?.runtime).toEqual({ name: "node", version: "v24" });
  });

  it("copes with an event that has no request, contexts, exception or stack", () => {
    const bare: ErrorEvent = { type: undefined, event_id: "event-2" };
    const stackless: ErrorEvent = { type: undefined, exception: { values: [{ type: "Error", value: EMAIL }] } };

    expect(JSON.parse(JSON.stringify(scrubErrorEvent(bare)))).toEqual({ event_id: "event-2" });
    expect(JSON.stringify(scrubErrorEvent(stackless))).not.toContain(EMAIL);
  });
});
