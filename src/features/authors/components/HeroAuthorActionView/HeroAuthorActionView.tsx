import { NEW_POEM_PATH, SIGN_IN_PATH } from "@/shared/config/account-paths";
import { ButtonLink, buttonClassName } from "@/shared/ui";

import { AUTHOR_EDITOR_PATH } from "../../model/author.constants";
import { HERO_ACTION_LABELS } from "../../model/author-messages";

import type { HeroAction, HeroAuthorActionViewProps } from "./HeroAuthorActionView.types";

const HERO_ACTION_PATHS = {
  join: SIGN_IN_PATH,
  becomeAuthor: AUTHOR_EDITOR_PATH,
  addPoem: NEW_POEM_PATH,
} as const satisfies Record<HeroAction, string>;

const ALL_LABELS = Object.values(HERO_ACTION_LABELS);

/** Every item shares one grid cell, so the slot is as wide as the longest label. */
const CELL_CLASS = "col-start-1 row-start-1";

const SIZER_CLASS = buttonClassName({
  variant: "onImage",
  size: "lg",
  edge: undefined,
  className: `${CELL_CLASS} invisible`,
});

/** The hero's second button in a slot of one width, so the first button never moves. */
export function HeroAuthorActionView({ action }: HeroAuthorActionViewProps) {
  return (
    <div className="grid justify-items-center">
      {ALL_LABELS.map((label) => (
        // Never seen, read out or focused: it only keeps the room of the widest button.
        <span key={label} aria-hidden="true" className={SIZER_CLASS}>
          {label}
        </span>
      ))}
      {action && (
        <ButtonLink href={HERO_ACTION_PATHS[action]} variant="onImage" size="lg" className={CELL_CLASS}>
          {HERO_ACTION_LABELS[action]}
        </ButtonLink>
      )}
    </div>
  );
}
