import Link from "next/link";
import type { ReactElement } from "react";

import { siteConfig } from "@/shared/config/site";

import { HeaderMenu } from "../HeaderMenu/HeaderMenu";
import type { SiteHeaderProps } from "./SiteHeader.types";

/** The header the root layout renders on every page: the home link and the navigation behind `HeaderMenu`. */
export function SiteHeader({ children }: SiteHeaderProps): ReactElement {
  const wordmark = (
    <Link href="/" className="text-lg font-semibold whitespace-nowrap">
      {siteConfig.name}
    </Link>
  );
  return <HeaderMenu wordmark={wordmark}>{children}</HeaderMenu>;
}
