import Link from "next/link";

import type { PoemAuthorLineProps } from "./PoemAuthorLine.types";

// Values of the approved mockup (ui-plan.md). Unlike the title links, keyboard focus keeps the accent colour: the
// outline alone marks it.
const AUTHOR_LINK_CLASS_NAME =
  "font-display text-xl leading-[1.4] text-accent [overflow-wrap:anywhere] transition-colors duration-200 motion-reduce:transition-none hover:text-title-hover hover:underline hover:underline-offset-4 focus-visible:rounded-[2px] focus-visible:outline-2 focus-visible:outline-offset-[3px] focus-visible:outline-accent";

/** The line under a public poem's title that names the author and links to the author's page. */
export function PoemAuthorLine({ name, href }: PoemAuthorLineProps) {
  return (
    <Link href={href} className={AUTHOR_LINK_CLASS_NAME}>
      {name}
    </Link>
  );
}
