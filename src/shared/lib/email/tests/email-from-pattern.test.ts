// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { readEmailConfig } from "../config";
import { EMAIL_ENV, EMAIL_FROM_PATTERN } from "../email.constants";

// The sender pattern as it was before the S8786 rewrite, copied verbatim, so the new pattern can be compared with it.
// It lives only here.
const OLD_EMAIL_FROM_PATTERN = /^(?:[^<>\r\n]+<[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+>|[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+)$/;

const API_KEY = "re_known-Secret_key123";

const SYMBOLS = ["a", ".", "@", "<", ">", " ", "\n"];
const MAX_LENGTH = 8;
const EXHAUSTIVE_TIMEOUT_MS = 120_000;
const MAX_REPORTED_DIFFERENCES = 5;

const CRAFTED_SENDER_LENGTH = 100_000;
const CRAFTED_SENDER_START = "a@b";
const CRAFTED_SENDER_LABEL = ".b";
const CRAFTED_SENDER_END = " ";
// The second branch of the pattern has its own copy of the host part, so the crafted host is also timed behind this.
const DISPLAY_NAME_PREFIX = "Poetry Hub <";
const BOUND_LIMIT_MS = 250;

function forEachStringUpTo(maxLength: number, visit: (text: string) => void, prefix = ""): void {
  visit(prefix);
  if (maxLength === 0) return;
  const shorterLength = maxLength - 1;
  for (const symbol of SYMBOLS) {
    const longerPrefix = prefix + symbol;
    forEachStringUpTo(shorterLength, visit, longerPrefix);
  }
}

function craftedSender(): string {
  const fixedLength = CRAFTED_SENDER_START.length + CRAFTED_SENDER_END.length;
  const labelsLength = CRAFTED_SENDER_LENGTH - fixedLength;
  const labelCount = Math.ceil(labelsLength / CRAFTED_SENDER_LABEL.length);
  const labels = CRAFTED_SENDER_LABEL.repeat(labelCount);
  return CRAFTED_SENDER_START + labels + CRAFTED_SENDER_END;
}

function elapsedMs(run: () => void): number {
  const start = performance.now();
  run();
  return performance.now() - start;
}

describe("EMAIL_FROM_PATTERN compared with the pattern before the rewrite", () => {
  // implements FR-4 of sonar-regex-backtracking
  it(
    "answers like the old pattern for every string up to length 8 over the characters it cares about",
    () => {
      const differences: string[] = [];
      let compared = 0;

      forEachStringUpTo(MAX_LENGTH, (text) => {
        compared += 1;
        const oldAnswer = OLD_EMAIL_FROM_PATTERN.test(text);
        const newAnswer = EMAIL_FROM_PATTERN.test(text);
        if (oldAnswer !== newAnswer && differences.length < MAX_REPORTED_DIFFERENCES) {
          differences.push(JSON.stringify(text));
        }
      });

      expect(differences).toEqual([]);
      expect(compared).toBeGreaterThan(6_000_000);
    },
    EXHAUSTIVE_TIMEOUT_MS,
  );

  // implements FR-4 of sonar-regex-backtracking
  it("stays a regular expression", () => {
    expect(EMAIL_FROM_PATTERN).toBeInstanceOf(RegExp);
  });
});

describe("readEmailConfig sender check", () => {
  beforeEach(() => {
    vi.stubEnv(EMAIL_ENV.apiKey, API_KEY);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  function readSender(sender: string): ReturnType<typeof readEmailConfig> {
    vi.stubEnv(EMAIL_ENV.from, sender);
    return readEmailConfig();
  }

  // implements FR-4 of sonar-regex-backtracking
  it.each([
    ["a bare address", "noreply@mail.example.test"],
    ["a display name and an address", "Poetry Hub <noreply@mail.example.test>"],
  ])("accepts %s", (_label, sender) => {
    const result = readSender(sender);

    expect(result).toEqual({ ok: true, config: { apiKey: API_KEY, from: sender } });
  });

  // implements FR-4 of sonar-regex-backtracking
  it.each([
    ["a line break in a bare address", "noreply@mail.example.test\n"],
    ["a line break inside a display name", "Poetry\nHub <noreply@mail.example.test>"],
    ["a line break inside the address", "noreply@mail.example\n.test"],
    ["two @ in a bare address", "no@reply@mail.example.test"],
    ["two @ in an address with a display name", "Poetry Hub <no@reply@mail.example.test>"],
    ["no dot in the host", "noreply@mailexampletest"],
    ["no host", "noreply@"],
    ["no host with a display name", "Poetry Hub <noreply@>"],
  ])("rejects %s as before", (_label, sender) => {
    const result = readSender(sender);

    expect(result).toEqual({ ok: false, variable: "EMAIL_FROM" });
    expect(OLD_EMAIL_FROM_PATTERN.test(sender)).toBe(false);
  });

  // implements FR-4 of sonar-regex-backtracking
  it.each([
    ["a host with a double dot", "a@b..c"],
    ["a host starting with a dot", "a@.b.c"],
    ["a host ending with a dot", "a@b.c."],
  ])("accepts %s, as the old pattern did", (_label, sender) => {
    const result = readSender(sender);

    expect(result).toEqual({ ok: true, config: { apiKey: API_KEY, from: sender } });
    expect(OLD_EMAIL_FROM_PATTERN.test(sender)).toBe(true);
  });

  // implements FR-4, FR-6 of sonar-regex-backtracking
  it.each([
    ["a bare address", ""],
    ["an address with a display name", DISPLAY_NAME_PREFIX],
  ])(`answers within ${BOUND_LIMIT_MS} ms on %s with a host of repeated labels ending in a space`, (_label, prefix) => {
    const sender = prefix + craftedSender();
    vi.stubEnv(EMAIL_ENV.from, sender);
    let result: ReturnType<typeof readEmailConfig> | undefined;

    const duration = elapsedMs(() => {
      result = readEmailConfig();
    });

    expect(sender).toHaveLength(prefix.length + CRAFTED_SENDER_LENGTH);
    expect(result).toEqual({ ok: false, variable: "EMAIL_FROM" });
    expect(duration).toBeLessThan(BOUND_LIMIT_MS);
  });
});
