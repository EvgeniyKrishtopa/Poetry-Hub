import Link from "next/link";

import { buttonClassName } from "../Button/button-class-name";

import type { ButtonLinkProps } from "./ButtonLink.types";

/** A navigation link drawn as a `Button`: same variants, sizes and styles, but an `<a>`, never a `<button>`. */
export function ButtonLink({ variant = "primary", size = "md", edge, className, ...props }: ButtonLinkProps) {
  const classes = buttonClassName({ variant, size, edge, className });

  return <Link className={classes} {...props} />;
}
