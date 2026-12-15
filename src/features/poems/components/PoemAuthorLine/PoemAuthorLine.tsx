import Link from "next/link";

import styles from "./PoemAuthorLine.module.css";
import type { PoemAuthorLineProps } from "./PoemAuthorLine.types";

const AUTHOR_LINK_CLASS_NAME = `${styles.link} font-display text-xl leading-[1.4] [overflow-wrap:anywhere]`;

/** The line under a public poem's title that names the author and links to the author's page. */
export function PoemAuthorLine({ name, href }: PoemAuthorLineProps) {
  return (
    <Link href={href} className={AUTHOR_LINK_CLASS_NAME}>
      {name}
    </Link>
  );
}
