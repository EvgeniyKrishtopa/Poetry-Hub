// @vitest-environment node
import type { ErrorEvent } from "@sentry/nextjs";
import { describe, expect, it } from "vitest";

import { scrubErrorEvent } from "../scrub-error-event";

// The address cleaning as it was before the S8786 rewrite, copied verbatim, so a run of the new code can be compared
// with it through the public function. It lives only here.
const OLD_QUERY_OR_FRAGMENT_PATTERN = /[?#][\s\S]*$/;

function oldStripQuery(url: string): string {
  return url.replace(OLD_QUERY_OR_FRAGMENT_PATTERN, "");
}

const SYMBOLS = ["?", "#", "a", "/", "\n", " "];
const MAX_LENGTH = 6;

const LONG_ADDRESS_LENGTH = 100_000;
const GUARD_LIMIT_MS = 2000;

function* stringsUpTo(maxLength: number, prefix = ""): Generator<string> {
  yield prefix;
  if (maxLength === 0) return;
  for (const symbol of SYMBOLS) yield* stringsUpTo(maxLength - 1, prefix + symbol);
}

function eventWithAddress(address: string): ErrorEvent {
  return {
    type: undefined,
    request: { url: address },
    exception: { values: [{ stacktrace: { frames: [{ filename: address, abs_path: address }] } }] },
  };
}

interface ScrubbedAddresses {
  readonly filename: string | undefined;
  readonly absPath: string | undefined;
  readonly requestUrl: string | undefined;
}

function scrubbedAddresses(address: string): ScrubbedAddresses {
  const scrubbed = scrubErrorEvent(eventWithAddress(address));
  const frame = scrubbed.exception?.values?.[0]?.stacktrace?.frames?.[0];
  return { filename: frame?.filename, absPath: frame?.abs_path, requestUrl: scrubbed.request?.url };
}

function elapsedMs(run: () => void): number {
  const start = performance.now();
  run();
  return performance.now() - start;
}

describe("scrubErrorEvent addresses compared with the cleaning before the rewrite", () => {
  // implements FR-3 of sonar-regex-backtracking
  it.each([
    ["a query", "https://poetry.example/auth/confirm?token_hash=abc"],
    ["a fragment", "https://poetry.example/login#access_token=abc"],
    ["a query and a fragment", "https://poetry.example/x?a=b#c=d"],
    ["a fragment before a query", "https://poetry.example/x#c=d?a=b"],
    ["a query with a line break", "https://poetry.example/x?a=b\nc=d"],
    ["neither", "https://poetry.example/chunk.js"],
    ["a mark at the start", "?a=b"],
    ["only a mark", "#"],
    ["an empty address", ""],
  ])("cleans %s in the frame file name, the frame path and the request address", (_case, address) => {
    const expected = oldStripQuery(address);

    const cleaned = scrubbedAddresses(address);

    expect(cleaned).toEqual({ filename: expected, absPath: expected, requestUrl: expected });
  });

  // implements FR-3 of sonar-regex-backtracking: every short address
  it("cleans every address up to length 6 as before", () => {
    const mismatches: string[] = [];
    for (const address of stringsUpTo(MAX_LENGTH)) {
      const expected = oldStripQuery(address);
      const cleaned = scrubbedAddresses(address);
      const same =
        cleaned.filename === expected && cleaned.absPath === expected && cleaned.requestUrl === expected;
      if (!same) mismatches.push(address);
    }

    expect(mismatches).toEqual([]);
  });

  // implements FR-3 of sonar-regex-backtracking: absent addresses stay absent
  it("leaves a missing address missing", () => {
    const event: ErrorEvent = { type: undefined, request: { method: "GET" } };

    const scrubbed = scrubErrorEvent(event);

    expect(scrubbed.request).toEqual({ url: undefined, method: "GET" });
  });
});

describe("scrubErrorEvent on a long crafted address", () => {
  // implements FR-6 of sonar-regex-backtracking: a regression guard, the old pattern was already linear
  it.each([
    ["question marks", "?".repeat(LONG_ADDRESS_LENGTH)],
    ["number signs", "#".repeat(LONG_ADDRESS_LENGTH)],
    ["a mark followed by line breaks", `?${"\n".repeat(LONG_ADDRESS_LENGTH)}`],
    ["no mark at all", "a".repeat(LONG_ADDRESS_LENGTH)],
  ])("answers within the limit on %s", (_case, address) => {
    const duration = elapsedMs(() => scrubbedAddresses(address));

    expect(duration).toBeLessThan(GUARD_LIMIT_MS);
  });
});
