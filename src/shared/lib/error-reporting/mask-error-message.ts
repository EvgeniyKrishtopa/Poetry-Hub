// Runs in the browser and on the server. Masking is by pattern and can miss, so it errs towards hiding: on this site
// Cyrillic or quoted text in an error message is most likely something a reader typed.

/** How much of the input is looked at, so a huge message cannot stall the patterns. */
const MAX_INPUT_LENGTH = 5000;

/** How much of the masked message is sent. */
const MAX_SENT_LENGTH = 500;

const WHITESPACE_PATTERN = /\s/;

/**
 * `?a=b` or `#a=b`: a query or fragment with parameters. The `=` part is optional so that each token is read once,
 * whether or not it has one; the replacer masks only the tokens that do. It runs before the masks below, which an
 * earlier match must not leave for a later one to split.
 */
const PARAMS_PATTERN = /[?#][^\s"'«»)=]*(?:=[^\s"'«»)]*)?/g;
const PARAMS_ASSIGNMENT = "=";
const PARAMS_PLACEHOLDER = "[params]";

/** In order: an earlier pattern's match must not be left for a later one to split. */
const MASKS: readonly (readonly [RegExp, string])[] = [
  // The lengths are the email standard's limits; without them a long word makes the search slow.
  [/[^\s@"'<>()«»]{1,64}@[^\s@"'<>()«»]{1,255}\.[A-Za-z]{2,}/g, "[email]"],
  // Ids, hashes, tokens and JWT parts: 16 or more such characters with at least one digit.
  [/\b(?=[A-Za-z0-9_-]*\d)[A-Za-z0-9_-]{16,}/g, "[id]"],
  [/\b\d{1,3}(?:\.\d{1,3}){3}\b/g, "[ip]"],
  // IPv6, the compressed form included. A clock time such as 12:00:00 is masked too.
  [/\b[0-9a-fA-F]{1,4}(?::[0-9a-fA-F]{0,4}){2,7}(?![0-9a-fA-F:])/g, "[ip]"],
  // A backslashed quote stays inside its quotation, and one that never closes runs to the end.
  [/"(?:[^"\\]|\\.)*(?:"|\\?$)/g, '"[text]"'],
  [/«[^»]*»?/g, "«[text]»"],
  // A run of Cyrillic words with the spaces and punctuation between them.
  [/[А-Яа-яЁёІіЇїЄєҐґ]+(?:[\s,.!?;:—-]+[А-Яа-яЁёІіЇїЄєҐґ]+)*/g, "[text]"],
];

/** A token that holds no `=` is not a parameter, so it is returned as it was. */
function maskParams(token: string): string {
  return token.includes(PARAMS_ASSIGNMENT) ? PARAMS_PLACEHOLDER : token;
}

/** The last word of a cut input may be half of a value that the patterns would no longer recognise: drop it. */
function dropLastWord(text: string): string {
  let end = text.length;
  while (end > 0) {
    const lastCharacter = text.charAt(end - 1);
    if (WHITESPACE_PATTERN.test(lastCharacter)) break;
    end -= 1;
  }
  return text.slice(0, end);
}

function cutInput(message: string): string {
  if (message.length <= MAX_INPUT_LENGTH) return message;
  const head = message.slice(0, MAX_INPUT_LENGTH);
  return dropLastWord(head);
}

/** The error message as the tracker may receive it: reader data replaced by placeholders, then cut. */
export function maskErrorMessage(message: string): string {
  let masked = cutInput(message);
  masked = masked.replace(PARAMS_PATTERN, maskParams);
  for (const [pattern, placeholder] of MASKS) masked = masked.replace(pattern, placeholder);
  return masked.slice(0, MAX_SENT_LENGTH);
}
