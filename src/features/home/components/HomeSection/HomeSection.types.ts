import type { ReactNode } from "react";

export interface HomeSectionProps {
  /** `surface` is a tinted band; `plain` sits on the page background. Bands alternate down the page. */
  readonly tone?: "plain" | "surface";
  /** The gap under the heading: `block` above a card grid, `stack` above running text or a list. */
  readonly spacing?: "block" | "stack";
  readonly children: ReactNode;
}
