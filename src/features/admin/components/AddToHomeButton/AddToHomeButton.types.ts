import type { HomeEntryKind } from "../../model/home-entry.types";

export interface AddToHomeButtonProps {
  /** A poem id, or an author's profile id, matching `kind`. */
  readonly id: string;
  readonly kind: HomeEntryKind;
  /** Whether the stored home list already holds it: only the message of the last press is shown then, no button. */
  readonly isChosen: boolean;
}
