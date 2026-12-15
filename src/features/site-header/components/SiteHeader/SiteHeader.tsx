import Image from "next/image";
import Link from "next/link";
import type { ReactElement } from "react";

import { siteConfig } from "@/shared/config/site";

import { HeaderMenu } from "../HeaderMenu/HeaderMenu";
import styles from "./SiteHeader.module.css";
import type { SiteHeaderProps } from "./SiteHeader.types";

const LOGO_LIGHT_SRC = "/logo-light.svg";
const LOGO_DARK_SRC = "/logo-dark.svg";
const LOGO_WIDTH = 230;
const LOGO_HEIGHT = 40;

/**
 * The logo: one image per theme, the stylesheet hides the other (design D4). Both load eagerly: a lazy image waits
 * for layout, which delays the logo on every page, and the hidden one costs only a small SVG request. The files are
 * static (unoptimised) and the alt text is the link's accessible name.
 */
function SiteLogo(): ReactElement {
  const common = {
    alt: siteConfig.name,
    width: LOGO_WIDTH,
    height: LOGO_HEIGHT,
    unoptimized: true,
    loading: "eager",
  } as const;
  const lightClassName = `${styles.logo} ${styles.logoLight}`;
  const darkClassName = `${styles.logo} ${styles.logoDark}`;
  return (
    <>
      <Image {...common} src={LOGO_LIGHT_SRC} alt={siteConfig.name} className={lightClassName} />
      <Image {...common} src={LOGO_DARK_SRC} alt={siteConfig.name} className={darkClassName} />
    </>
  );
}

/** The header the root layout renders on every page: the home link and the navigation behind `HeaderMenu`. */
export function SiteHeader({ children, settings }: SiteHeaderProps): ReactElement {
  const wordmark = (
    <Link href="/" className={styles.wordmark}>
      <SiteLogo />
    </Link>
  );
  return (
    <HeaderMenu wordmark={wordmark} settings={settings}>
      {children}
    </HeaderMenu>
  );
}
