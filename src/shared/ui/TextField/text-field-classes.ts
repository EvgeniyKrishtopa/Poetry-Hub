import styles from "./TextField.module.css";
import type { TextFieldLayout } from "./TextField.types";

interface TextFieldClasses {
  readonly wrapper: string;
  readonly label: string;
  readonly input: string;
  readonly error: string;
  /** The row the error shares with the counter, when the field has one. */
  readonly foot: string;
}

/** The text input look: also used by inputs `TextField` can't render, such as the author editor's textarea. */
export const FIELD_INPUT_CLASS =
  "rounded-md border border-border bg-background px-3 py-2 text-base outline-none focus:border-accent aria-invalid:border-danger aria-invalid:focus:border-danger";

/**
 * A field's movement on focus and on error, also for controls `TextField` can't render. The label must stand right
 * before its control.
 */
export const FIELD_MOTION_CLASSES = { label: styles.label, control: styles.control } as const;

const ERROR_BASE = "text-sm font-medium text-danger";

const FOOT_BASE = "flex items-baseline gap-3";

/**
 * `columns` places its parts in the caller's grid: from 600 px wide the label sits in the first
 * column, level with the input, and below that everything stacks (the editor's row breakpoint).
 */
export const TEXT_FIELD_CLASSES: Readonly<Record<TextFieldLayout, TextFieldClasses>> = {
  stacked: {
    wrapper: "flex flex-col gap-1",
    label: "text-sm font-medium",
    input: FIELD_INPUT_CLASS,
    error: ERROR_BASE,
    foot: FOOT_BASE,
  },
  columns: {
    wrapper: "contents",
    label: "text-sm font-medium min-[600px]:col-start-1 min-[600px]:pt-2",
    input: `${FIELD_INPUT_CLASS} w-full max-w-sm min-[600px]:col-start-2`,
    error: `${ERROR_BASE} min-[600px]:col-start-2`,
    foot: `${FOOT_BASE} w-full max-w-sm min-[600px]:col-start-2`,
  },
};
