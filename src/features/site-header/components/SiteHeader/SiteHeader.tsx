import { getImageProps } from "next/image";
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
const DARK_SCHEME_MEDIA = "(prefers-color-scheme: dark)";

/**
 * The logo: the light drawing is the image, the dark one is a source the browser picks under a dark colour scheme,
 * so only one file is fetched. The files are static (unoptimised) and the alt text is the link's accessible name.
 */
function SiteLogo(): ReactElement {
  const common = { alt: siteConfig.name, width: LOGO_WIDTH, height: LOGO_HEIGHT, unoptimized: true };
  const light = getImageProps({ ...common, src: LOGO_LIGHT_SRC, loading: "eager" });
  const dark = getImageProps({ ...common, src: LOGO_DARK_SRC });
  const imageProps = light.props;
  const darkSrc = dark.props.src;
  return (
    <picture>
      <source media={DARK_SCHEME_MEDIA} srcSet={darkSrc} />
      <img {...imageProps} alt={siteConfig.name} className={styles.logo} />
    </picture>
  );
}

/** The header the root layout renders on every page: the home link and the navigation behind `HeaderMenu`. */
export function SiteHeader({ children }: SiteHeaderProps): ReactElement {
  const wordmark = (
    <Link href="/" className={styles.wordmark}>
      <SiteLogo />
    </Link>
  );
  return <HeaderMenu wordmark={wordmark}>{children}</HeaderMenu>;
}
