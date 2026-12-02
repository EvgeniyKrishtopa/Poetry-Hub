// @vitest-environment node
import { describe, expect, it } from "vitest";

import { maskErrorMessage } from "../mask-error-message";

// The reference below is the masking as it was before the S8786 rewrite, copied verbatim: the new patterns and the new
// helper stay private, so the public function is the only thing two runs can be compared through. It lives only here.
const OLD_MAX_INPUT_LENGTH = 5000;
const OLD_MAX_SENT_LENGTH = 500;
const OLD_CUT_WORD_PATTERN = /\S*$/;
const OLD_MASKS: readonly (readonly [RegExp, string])[] = [
  [/[?#][^\s"'«»)]*=[^\s"'«»)]*/g, "[params]"],
  [/[^\s@"'<>()«»]{1,64}@[^\s@"'<>()«»]{1,255}\.[A-Za-z]{2,}/g, "[email]"],
  [/\b(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{16,}/g, "[id]"],
  [/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, "[ip]"],
  [/\b[0-9a-fA-F]{1,4}(?::[0-9a-fA-F]{0,4}){2,7}(?![0-9a-fA-F:])/g, "[ip]"],
  [/"(?:[^"\\]|\\.)*(?:"|\\?$)/g, '"[text]"'],
  [/«[^»]*(?:»|$)/g, "«[text]»"],
  [/[А-Яа-яЁёІіЇїЄєҐґ]+(?:[\s,.!?;:—-]+[А-Яа-яЁёІіЇїЄєҐґ]+)*/g, "[text]"],
];

function oldCutInput(message: string): string {
  if (message.length <= OLD_MAX_INPUT_LENGTH) return message;
  const head = message.slice(0, OLD_MAX_INPUT_LENGTH);
  return head.replace(OLD_CUT_WORD_PATTERN, "");
}

function oldMaskErrorMessage(message: string): string {
  let masked = oldCutInput(message);
  for (const [pattern, placeholder] of OLD_MASKS) masked = masked.replace(pattern, placeholder);
  return masked.slice(0, OLD_MAX_SENT_LENGTH);
}

const SYMBOLS = ["?", "#", "=", "«", "»", '"', "a", "1", "@", ".", " ", "\t", "\n"];
// 13 symbols to the power of 6 strings without a cut, and to the power of 3 with one: each of those needs a 5000
// character message, which costs about 80 µs a run, so a longer padded run would take half a minute.
const UNPADDED_MAX_LENGTH = 6;
const PADDED_MAX_LENGTH = 3;
const SLOW_TEST_TIMEOUT_MS = 120_000;

// Russian words with spaces between them: the last mask turns the whole run into one placeholder, and every word is
// short, so the old cut pattern stays fast on it.
const FILLER_WORD = "я ";
const FILLER_SEPARATOR = " ";
const FILLER_PLACEHOLDER = "[text]";

const LONG_INPUT_LENGTH = 100_000;
const GUARD_LIMIT_MS = 2000;

// Whitespace beyond the ASCII kind: both implementations rely on `\s`, which also covers these.
const NO_BREAK_SPACE = String.fromCodePoint(0x00a0);
const BYTE_ORDER_MARK = String.fromCodePoint(0xfeff);
const EM_SPACE = String.fromCodePoint(0x2003);
const UNICODE_WHITESPACE_SYMBOLS = [NO_BREAK_SPACE, BYTE_ORDER_MARK, EM_SPACE, "a", "?", "="];

function* stringsUpTo(maxLength: number, symbols: readonly string[] = SYMBOLS, prefix = ""): Generator<string> {
  yield prefix;
  if (maxLength === 0) return;
  for (const symbol of symbols) yield* stringsUpTo(maxLength - 1, symbols, prefix + symbol);
}

/** A message whose 5000-character cut lands after `cutOffset` characters of `text`. */
function messageCutInside(text: string, cutOffset: number): string {
  const fillerLength = OLD_MAX_INPUT_LENGTH - cutOffset - FILLER_SEPARATOR.length;
  const filler = FILLER_WORD.repeat(fillerLength).slice(0, fillerLength);
  return `${filler}${FILLER_SEPARATOR}${text}Z`;
}

function differences(messages: Iterable<string>): string[] {
  const found: string[] = [];
  for (const message of messages) {
    if (maskErrorMessage(message) !== oldMaskErrorMessage(message)) found.push(message.slice(-12));
  }
  return found;
}

function* cutsInside(text: string): Generator<string> {
  for (let cutOffset = 0; cutOffset <= text.length; cutOffset += 1) yield messageCutInside(text, cutOffset);
}

function* cutsInsideEvery(texts: Iterable<string>): Generator<string> {
  for (const text of texts) yield* cutsInside(text);
}

function elapsedMs(run: () => void): number {
  const start = performance.now();
  run();
  return performance.now() - start;
}

const VALUES = [
  "reader.one+x@example.test",
  "8f14e45f-ceea-4e67-a1b2-3c4d5e6f7a8b",
  "eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxMjM0NTY3ODkwIn0",
  "203.0.113.7",
  "2001:db8:85a3:0:0:8a2e:370:7334",
  "2001:db8::1",
  "?token_hash=abc&type=email",
  "#access_token=abc",
  "/login?a=b=c#d=e",
  '"my secret poem"',
  "«my secret poem»",
  "«my secret",
  'say "I wandered lonely',
];

describe("maskErrorMessage compared with the masking before the rewrite", () => {
  // implements FR-1 of sonar-regex-backtracking: the padded messages put the compared 500 characters on the string
  it("keeps the padding out of the compared part of the output", () => {
    const message = messageCutInside("a b?c=d e", 8);
    const masked = oldMaskErrorMessage(message);

    expect(masked.startsWith(FILLER_PLACEHOLDER)).toBe(true);
    expect(masked).toContain("[params]");
    expect(masked.length).toBeLessThan(OLD_MAX_SENT_LENGTH);
  });

  // implements FR-1, FR-2 of sonar-regex-backtracking: every short string, no cut
  it(
    "gives the same output on every string up to length 6",
    () => {
      expect(differences(stringsUpTo(UNPADDED_MAX_LENGTH))).toEqual([]);
    },
    SLOW_TEST_TIMEOUT_MS,
  );

  // implements FR-1 of sonar-regex-backtracking: the cut lands at every position of every short string
  it(
    "gives the same output when the cut lands inside any string up to length 3",
    () => {
      expect(differences(cutsInsideEvery(stringsUpTo(PADDED_MAX_LENGTH)))).toEqual([]);
    },
    SLOW_TEST_TIMEOUT_MS,
  );

  // implements FR-1 of sonar-regex-backtracking: whitespace that is not ASCII is still whitespace for the cut
  it("gives the same output when the cut lands among no-break and other Unicode whitespace", () => {
    const strings = stringsUpTo(PADDED_MAX_LENGTH, UNICODE_WHITESPACE_SYMBOLS);

    expect(differences(cutsInsideEvery(strings))).toEqual([]);
  });

  // implements FR-1 of sonar-regex-backtracking: the cut lands inside a piece of data a later mask recognises
  it("gives the same output when the cut lands inside an address, an id, a token, a parameter or a quotation", () => {
    expect(differences(cutsInsideEvery(VALUES))).toEqual([]);
  });

  // implements FR-2 of sonar-regex-backtracking
  it.each([
    ["a query with a parameter", "fetch /auth/confirm?token_hash=abc&type=email failed"],
    ["a fragment with a parameter", "bad address /login#access_token=abc"],
    ["several equals signs", "a?b=c=d e#f=g=h"],
    ["a mark without an equals sign", "see ? and # and ?x and #y done"],
    ["an unclosed quotation", "title «My secret"],
    ["many opening quotes and no closing one", "«« « «a «"],
    ["a closed quotation next to an unclosed one", "«a» and «b"],
  ])("gives the same output on %s", (_case, message) => {
    expect(maskErrorMessage(message)).toBe(oldMaskErrorMessage(message));
  });
});

describe("maskErrorMessage on a long crafted input", () => {
  // implements FR-6 of sonar-regex-backtracking: a regression guard, since the input is cut to 5000 characters first
  it.each([
    ["opening quotes", "«".repeat(LONG_INPUT_LENGTH)],
    ["question marks", "?".repeat(LONG_INPUT_LENGTH)],
    ["number signs", "#".repeat(LONG_INPUT_LENGTH)],
    ["a word followed by a space", `${"a".repeat(LONG_INPUT_LENGTH)} `],
    ["spaces", " ".repeat(LONG_INPUT_LENGTH)],
  ])("answers within the limit on %s", (_case, message) => {
    const duration = elapsedMs(() => maskErrorMessage(message));

    expect(duration).toBeLessThan(GUARD_LIMIT_MS);
  });
});
