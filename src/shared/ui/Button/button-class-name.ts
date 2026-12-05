import styles from "./Button.module.css";
import type { ButtonEdge, ButtonSize, ButtonVariant } from "./Button.types";

const EDGE_CLASS: Record<ButtonEdge, string> = { start: styles.edgeStart, end: styles.edgeEnd };

interface ButtonClassNameOptions {
  readonly variant: ButtonVariant;
  readonly size: ButtonSize;
  readonly edge: ButtonEdge | undefined;
  readonly className: string | undefined;
}

/** The class list `Button` and `ButtonLink` share. */
export function buttonClassName({ variant, size, edge, className }: ButtonClassNameOptions): string {
  const edgeClass = edge && EDGE_CLASS[edge];
  const classes = [styles.button, styles[variant], styles[size], edgeClass, className];
  return classes.filter(Boolean).join(" ");
}
