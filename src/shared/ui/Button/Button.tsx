import { buttonClassName } from "./button-class-name";
import type { ButtonProps } from "./Button.types";

export function Button({ variant = "primary", size = "md", edge, className, type = "button", ...props }: ButtonProps) {
  const classes = buttonClassName({ variant, size, edge, className });

  return <button type={type} className={classes} {...props} />;
}
