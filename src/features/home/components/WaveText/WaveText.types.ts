export interface WaveTextProps {
  /** The heading's classes: its face, size and resting weight. */
  readonly className: string;
  readonly text: string;
}

/** A letter held at the width it takes in the plain heading. */
export interface HeldLetter {
  readonly glyph: string;
  /** CSS pixels. */
  readonly width: number;
}

export type HeldPart =
  | { readonly kind: "space"; readonly text: string }
  | { readonly kind: "word"; readonly letters: readonly HeldLetter[] };
