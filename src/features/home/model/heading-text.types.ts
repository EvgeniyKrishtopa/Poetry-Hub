/** A heading's text cut for the wave: runs of spaces, and words as their visible characters. */
export type HeadingPart =
  | { readonly kind: "space"; readonly text: string }
  | { readonly kind: "word"; readonly letters: readonly string[] };
