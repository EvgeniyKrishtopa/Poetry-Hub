/** `join` for a guest, `addPoem` for a public author, `becomeAuthor` for every other signed-in reader. */
export type HeroAction = "join" | "becomeAuthor" | "addPoem";

export interface HeroAuthorActionViewProps {
  /** `null` keeps the button's place empty: still loading, or the session is unknown. */
  readonly action: HeroAction | null;
}
