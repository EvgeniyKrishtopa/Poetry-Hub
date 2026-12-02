import { describe, expect, it } from "vitest";

import { SEPARATOR_LINE } from "../markdown.constants";
import { applyFormat } from "../markdown-format";
import type { FormattedText, TextSelection } from "../markdown.types";

// The separator edit as it was before the S8786 rewrite: the `before` pattern copied verbatim, and the private logic
// around it (the `after` trim, the choice of separator block and the cursor) copied from the old function. It lives
// only here, so the new code can be compared with it through `applyFormat`.
const OLD_BLANK_LINES_AT_END_PATTERN = /(?:\n[ \t]*)*$/;
const OLD_BLANK_LINES_AT_START_PATTERN = /^(?:[ \t]*\n)*/;
const SEPARATOR_BLOCK = `\n\n${SEPARATOR_LINE}\n\n`;

function oldInsertSeparator(text: string, { start, end }: TextSelection): FormattedText {
  const before = text.slice(0, start).replace(OLD_BLANK_LINES_AT_END_PATTERN, "");
  const after = text.slice(end).replace(OLD_BLANK_LINES_AT_START_PATTERN, "");
  const inserted = before === "" ? SEPARATOR_BLOCK.trimStart() : SEPARATOR_BLOCK;
  const cursor = before.length + inserted.length;
  return { text: `${before}${inserted}${after}`, selection: { start: cursor, end: cursor } };
}

const SYMBOLS = ["\n", "\r", " ", "\t", "a"];
const MAX_LENGTH = 8;
// All strings of length 0 to 8 over five symbols: about 488 000, so this guards against a silently shortened walk.
const MIN_COMPARED_STRINGS = 400_000;
// The second comparison puts the cursor at every position of a short head, then a blank line and a word after it.
const TAIL_HEAD_MAX_LENGTH = 5;
const TAIL_AFTER_CURSOR = "\n \nz";
const EXHAUSTIVE_TIMEOUT_MS = 120_000;
const MAX_REPORTED_DIFFERENCES = 5;

const CRAFTED_LINE_BREAK_COUNT = 100_000;
const CRAFTED_TAIL = "a";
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

function applySeparatorAt(text: string, cursor: number): FormattedText {
  return applyFormat(text, { start: cursor, end: cursor }, "separator");
}

function elapsedMs(run: () => void): number {
  const start = performance.now();
  run();
  return performance.now() - start;
}

describe("the stanza separator compared with the code before the rewrite", () => {
  // implements FR-5 of sonar-regex-backtracking
  it(
    "gives the old text and cursor for every text up to length 8 over the characters the pattern cares about",
    () => {
      const differences: string[] = [];
      let compared = 0;

      forEachStringUpTo(MAX_LENGTH, (text) => {
        compared += 1;
        const cursor = text.length;
        const expected = oldInsertSeparator(text, { start: cursor, end: cursor });
        const actual = applySeparatorAt(text, cursor);
        const isSame = actual.text === expected.text && actual.selection.start === expected.selection.start;
        if (!isSame && differences.length < MAX_REPORTED_DIFFERENCES) {
          differences.push(JSON.stringify(text));
        }
      });

      expect(differences).toEqual([]);
      expect(compared).toBeGreaterThan(MIN_COMPARED_STRINGS);
    },
    EXHAUSTIVE_TIMEOUT_MS,
  );

  // implements FR-5 of sonar-regex-backtracking
  it("gives the old text and cursor with a tail after the cursor, wherever the cursor is", () => {
    const differences: string[] = [];

    forEachStringUpTo(TAIL_HEAD_MAX_LENGTH, (head) => {
      const text = head + TAIL_AFTER_CURSOR;
      for (let cursor = 0; cursor <= head.length; cursor += 1) {
        const expected = oldInsertSeparator(text, { start: cursor, end: cursor });
        const actual = applySeparatorAt(text, cursor);
        if (actual.text !== expected.text && differences.length < MAX_REPORTED_DIFFERENCES) {
          differences.push(JSON.stringify({ text, cursor }));
        }
      }
    });

    expect(differences).toEqual([]);
  });
});

describe("applyFormat separator", () => {
  // implements FR-5 of sonar-regex-backtracking
  it("removes whole blank lines before the cursor, one of them with spaces and a tab", () => {
    const text = "строфа\n\n \t\n";

    const result = applySeparatorAt(text, text.length);

    expect(result.text).toBe(`строфа${SEPARATOR_BLOCK}`);
    expect(result.selection).toEqual({ start: result.text.length, end: result.text.length });
  });

  // implements FR-5 of sonar-regex-backtracking
  it("keeps trailing spaces that have no line break before them", () => {
    const text = "word  ";

    const result = applySeparatorAt(text, text.length);

    expect(result.text).toBe(`word  ${SEPARATOR_BLOCK}`);
  });

  // implements FR-5 of sonar-regex-backtracking
  it("drops the line break and the spaces after it, but not the word before them", () => {
    const text = "word\n  ";

    const result = applySeparatorAt(text, text.length);

    expect(result.text).toBe(`word${SEPARATOR_BLOCK}`);
  });
});

describe("applyFormat separator on a long run of line breaks", () => {
  // implements FR-5, FR-6 of sonar-regex-backtracking
  it(`answers within ${BOUND_LIMIT_MS} ms on 100 000 line breaks followed by one letter before the cursor`, () => {
    const text = "\n".repeat(CRAFTED_LINE_BREAK_COUNT) + CRAFTED_TAIL;
    let result: FormattedText | undefined;

    const duration = elapsedMs(() => {
      result = applySeparatorAt(text, text.length);
    });

    expect(result?.text).toBe(`${text}${SEPARATOR_BLOCK}`);
    expect(duration).toBeLessThan(BOUND_LIMIT_MS);
  });
});
