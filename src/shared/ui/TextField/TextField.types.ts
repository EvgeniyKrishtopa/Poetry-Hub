import type { ComponentPropsWithoutRef } from "react";

/**
 * `stacked`: the label above the input, in one column (forms).
 * `columns`: the label and the input become items of the caller's two-column grid, the label in
 * the first column and the input and error in the second (the author editor's field rows).
 */
export type TextFieldLayout = "stacked" | "columns";

/** The value's length as its field rule measures it, and the rule's limit. */
interface TextFieldCounter {
  readonly length: number;
  readonly maxLength: number;
}

/** The input's own props, minus what `TextField` wires itself (id, styling, error state). */
type NativeInputProps = Omit<
  ComponentPropsWithoutRef<"input">,
  "id" | "className" | "aria-invalid" | "aria-describedby"
>;

export interface TextFieldProps extends NativeInputProps {
  readonly label: string;
  readonly error?: string;
  readonly layout?: TextFieldLayout;
  /** Moves on focus and on error although its type is neither email nor password. */
  readonly moves?: boolean;
  /** Shown under the input, in one row with the error. Typing past the limit is not capped. */
  readonly counter?: TextFieldCounter;
}
