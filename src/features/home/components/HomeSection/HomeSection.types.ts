import type { ReactNode } from "react";

export interface HomeSectionProps {
  /** The gap under the heading: `block` above a card grid, `stack` above running text or a list. */
  readonly spacing?: "block" | "stack";
  readonly children: ReactNode;
}
