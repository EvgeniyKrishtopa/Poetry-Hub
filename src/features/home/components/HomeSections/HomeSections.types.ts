import type { ReactNode } from "react";

export interface HomeSectionsProps {
  /** Handed through to the hero. Rendered outside the cache scope by the route. */
  readonly authorAction?: ReactNode;
}
