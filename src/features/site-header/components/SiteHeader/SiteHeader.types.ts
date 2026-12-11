import type { ReactNode } from "react";

export interface SiteHeaderProps {
  /** The navigation items the root layout composes from other features. */
  readonly children: ReactNode;
  /** A site setting the root layout composes from another feature; see `HeaderMenuProps`. */
  readonly settings?: ReactNode;
}
