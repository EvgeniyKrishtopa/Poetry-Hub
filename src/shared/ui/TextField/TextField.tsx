import { useId } from "react";

import { FIELD_MOTION_CLASSES, TEXT_FIELD_CLASSES } from "./text-field-classes";
import type { TextFieldProps } from "./TextField.types";

/** The input types whose fields always move on focus and on error; others move only when asked to. */
const SPRINGY_INPUT_TYPES: ReadonlySet<string> = new Set(["email", "password"]);

type MotionProps = Pick<TextFieldProps, "type" | "readOnly" | "moves">;

/** A read-only field is not editable and stays still. */
function movesOnSprings({ type, readOnly, moves }: MotionProps): boolean {
  if (readOnly) return false;
  if (moves) return true;
  return type !== undefined && SPRINGY_INPUT_TYPES.has(type);
}

/**
 * A labelled input with its error wired up for assistive tech. Works uncontrolled (auth forms)
 * and controlled (the author editor's draft). The danger border stays while the field is focused.
 */
// implements NFR-4 of add-supabase-auth: token utilities only, no color literals
export function TextField({ label, error, layout = "stacked", moves, ...inputProps }: TextFieldProps) {
  const id = useId();
  const errorId = `${id}-error`;
  const classes = TEXT_FIELD_CLASSES[layout];
  const springy = movesOnSprings({ ...inputProps, moves });
  const labelClass = springy ? `${classes.label} ${FIELD_MOTION_CLASSES.label}` : classes.label;
  const inputClass = springy ? `${classes.input} ${FIELD_MOTION_CLASSES.control}` : classes.input;

  return (
    <div className={classes.wrapper}>
      <label htmlFor={id} className={labelClass}>
        {label}
      </label>
      {/* The label's lift selects the input right after it: nothing goes between the two. */}
      <input
        id={id}
        {...inputProps}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : undefined}
        className={inputClass}
      />
      {error && (
        <p id={errorId} className={classes.error}>
          {error}
        </p>
      )}
    </div>
  );
}
