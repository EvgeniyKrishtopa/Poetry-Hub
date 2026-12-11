import { create } from "zustand";

import { THEME_CHOICE, type ThemeChoice } from "./theme.constants";

/** The current choice while the page is open; `localStorage` keeps it between visits (design D2). */
export interface ThemeState {
  readonly choice: ThemeChoice;
  /** Updates the store, the document's theme attribute and the stored value; a refused storage is swallowed. */
  readonly setChoice: (choice: ThemeChoice) => void;
  /** Takes the choice the head script applied, from the document and never from storage. */
  readonly syncFromDocument: () => void;
}

export const useThemeStore = create<ThemeState>()(() => ({
  choice: THEME_CHOICE.system,
  setChoice: () => {
    throw new Error("not implemented");
  },
  syncFromDocument: () => {
    throw new Error("not implemented");
  },
}));
