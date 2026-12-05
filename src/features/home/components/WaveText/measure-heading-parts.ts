import type { HeadingPart } from "../../model/heading-text.types";

import type { HeldLetter, HeldPart } from "./WaveText.types";

/** Browsers lay text out in steps of a sixty-fourth of a pixel. */
const LAYOUT_UNITS_PER_PX = 64;

/**
 * Each letter's width as the browser has drawn it inside the whole run, kerning included. `textNode` holds
 * exactly the text the parts were cut from. A letter's width is what it adds to its word measured from the
 * word's start: widths measured letter by letter are each rounded up, and their sum would widen the line.
 */
export function measureHeadingParts(textNode: Text, parts: readonly HeadingPart[]): readonly HeldPart[] {
  const range = document.createRange();
  let offset = 0;

  function measureWord(glyphs: readonly string[]): readonly HeldLetter[] {
    range.setStart(textNode, offset);
    let widthBefore = 0;
    return glyphs.map((glyph) => {
      offset += glyph.length;
      range.setEnd(textNode, offset);
      const box = range.getBoundingClientRect();
      const widthThrough = Math.floor(box.width * LAYOUT_UNITS_PER_PX) / LAYOUT_UNITS_PER_PX;
      const width = widthThrough - widthBefore;
      widthBefore = widthThrough;
      return { glyph, width };
    });
  }

  return parts.map((part): HeldPart => {
    if (part.kind === "space") {
      offset += part.text.length;
      return part;
    }
    const letters = measureWord(part.letters);
    return { kind: "word", letters };
  });
}
