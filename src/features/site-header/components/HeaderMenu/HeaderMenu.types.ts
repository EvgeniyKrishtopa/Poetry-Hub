import type { ReactNode } from "react";

export interface HeaderMenuProps {
  /** The home link, always visible beside the menu button. */
  readonly wordmark: ReactNode;
  /** The navigation items, server-rendered by the caller; each one becomes a direct child of the `nav`. */
  readonly children: ReactNode;
  /** A site setting, not a navigation item: after the items, and in the panel on its own row at the bottom. */
  readonly settings?: ReactNode;
}
