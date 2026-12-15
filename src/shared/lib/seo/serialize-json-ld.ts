import "server-only";

import type { JsonLdNode } from "./json-ld.types";

// U+2028 and U+2029 are built from their code points: written as characters they would be invisible, and inside
// a regular expression literal they would end the line.
const LINE_SEPARATOR_CODE = 0x2028;
const PARAGRAPH_SEPARATOR_CODE = 0x2029;

/**
 * What could end the script element or add markup inside it: the angle brackets and the ampersand, plus the two
 * line separators some script parsers treat as the end of a line (web-vitals-and-search-visibility NFR-2).
 */
const UNSAFE_CHARACTERS = new RegExp(
  `[<>&${String.fromCharCode(LINE_SEPARATOR_CODE)}${String.fromCharCode(PARAGRAPH_SEPARATOR_CODE)}]`,
  "g",
);

const UNICODE_ESCAPE_PREFIX = "\\u";
const HEX_RADIX = 16;
const ESCAPE_DIGITS = 4;

function toUnicodeEscape(character: string): string {
  const hexCode = character.charCodeAt(0).toString(HEX_RADIX).padStart(ESCAPE_DIGITS, "0");
  return `${UNICODE_ESCAPE_PREFIX}${hexCode}`;
}

/**
 * The node as JSON text that is safe inside `<script type="application/ld+json">`: each unsafe character becomes
 * a `\uXXXX` escape, which stays valid JSON, so parsing the text gives back the same strings. These characters
 * never occur outside a string value, so replacing them in the whole text cannot touch the structure.
 */
export function serializeJsonLd(node: JsonLdNode): string {
  const json = JSON.stringify(node);
  return json.replace(UNSAFE_CHARACTERS, toUnicodeEscape);
}
