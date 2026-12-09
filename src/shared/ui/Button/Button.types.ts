import type { ComponentPropsWithRef } from "react";

/**
 * `onImage` is the white outline for a button over a photo (the home hero); it is never used on a plain page.
 * `copper` is the main action with an arrow badge, and `outline` has a copper-tinted border; each has a short list of
 * places it is used (interaction-styling FR-9 and FR-8), so neither is the default.
 */
export type ButtonVariant = "primary" | "ghost" | "danger" | "onImage" | "outline" | "copper";

/** `lg` is the hero and call-to-action size (14 to 16 px type); `md`, at 14 px, is the size every other button uses. */
export type ButtonSize = "md" | "lg";

/**
 * For a borderless button that starts or ends a row: it is pulled out by its own side padding, so its label,
 * not its padding box, sits on the column's edge. `stacked` pulls at the start only while its row, marked with
 * `STACKED_ROW_CLASS`, stands as a column.
 */
export type ButtonEdge = "start" | "end" | "stacked";

/** The native button's props, `ref` included (a plain prop in React 19). */
export interface ButtonProps extends ComponentPropsWithRef<"button"> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  edge?: ButtonEdge;
}
