import { create } from "zustand";

import { THEME_ATTRIBUTE, readDocumentTheme } from "@/shared/config/theme";

import { THEME_CHOICE, THEME_STORAGE_KEY, type ThemeChoice } from "./theme.constants";

/** The current choice while the page is open; `localStorage` keeps it between visits (design D2). */
export interface ThemeState {
  readonly choice: ThemeChoice;
  /** Updates the store, the document's theme attribute and the stored value; a refused storage is swallowed. */
  readonly setChoice: (choice: ThemeChoice) => void;
  /** Takes the choice the head script applied, from the document and never from storage. */
  readonly syncFromDocument: () => void;
}

function applyToDocument(choice: ThemeChoice): void {
  const root = document.documentElement;
  if (choice === THEME_CHOICE.system) root.removeAttribute(THEME_ATTRIBUTE);
  else root.setAttribute(THEME_ATTRIBUTE, choice);
}

function storeChoice(choice: ThemeChoice): void {
  try {
    if (choice === THEME_CHOICE.system) localStorage.removeItem(THEME_STORAGE_KEY);
    else localStorage.setItem(THEME_STORAGE_KEY, choice);
  } catch {
    // The browser refuses storage: the choice still holds until the page is reloaded.
  }
}

export const useThemeStore = create<ThemeState>()((set) => ({
  choice: THEME_CHOICE.system,
  setChoice: (choice) => {
    applyToDocument(choice);
    storeChoice(choice);
    set({ choice });
  },
  syncFromDocument: () => {
    const theme = readDocumentTheme();
    set({ choice: theme ?? THEME_CHOICE.system });
  },
}));
