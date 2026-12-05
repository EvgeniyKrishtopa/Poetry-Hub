import { describe, expect, it } from "vitest";

import { splitHeadingText } from "../../model/split-heading-text";

const NO_BREAK_SPACE = String.fromCharCode(0xa0);

/** The parts as strings: a space run as it is, a word as its letters. */
function describeParts(text: string) {
  const parts = splitHeadingText(text);
  return parts.map((part) => (part.kind === "space" ? part.text : [...part.letters]));
}

// implements FR-11 of responsive-header-and-layout-polish
describe("splitHeadingText", () => {
  it("cuts the text into words of letters and the spaces between them", () => {
    expect(describeParts("Ты  и я")).toEqual([["Т", "ы"], "  ", ["и"], " ", ["я"]]);
  });

  it("keeps a letter stored with a separate accent as one letter", () => {
    const decomposed = "Край".normalize("NFD");

    const parts = describeParts(decomposed);

    expect(parts).toEqual([["К", "р", "а", "й".normalize("NFD")]]);
  });

  it("ends a word after a hyphen or a dash, where the plain text may wrap", () => {
    expect(describeParts("кто-то—да")).toEqual([["к", "т", "о", "-"], ["т", "о", "—"], ["д", "а"]]);
  });

  it("keeps the words around a no-break space together", () => {
    const text = `о${NO_BREAK_SPACE}нас`;

    expect(describeParts(text)).toEqual([["о", NO_BREAK_SPACE, "н", "а", "с"]]);
  });
});
