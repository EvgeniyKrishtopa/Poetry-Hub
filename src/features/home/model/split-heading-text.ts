import type { HeadingPart } from "./heading-text.types";

/**
 * The places a line may break: a run of ordinary spaces (a no-break space is not one of them), or the end of a
 * word. A word also ends after a hyphen or a dash, where the browser may wrap the plain text.
 */
const PARTS = /([ \t\n\r\f]+)|[^ \t\n\r\f\-–—]*[\-–—]+|[^ \t\n\r\f\-–—]+/g;

/** The parts of a heading, in order; joined back they are the text. */
export function splitHeadingText(text: string): readonly HeadingPart[] {
  // Visible characters, so a letter stored with a separate accent stays one letter.
  const segmenter = new Intl.Segmenter();

  return Array.from(text.matchAll(PARTS), ([part, spaces]): HeadingPart => {
    if (spaces !== undefined) return { kind: "space", text: spaces };

    const segments = segmenter.segment(part);
    const letters = Array.from(segments, ({ segment }) => segment);
    return { kind: "word", letters };
  });
}
