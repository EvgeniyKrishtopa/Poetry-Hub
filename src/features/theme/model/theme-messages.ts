import { THEME_CHOICE, type ThemeChoice } from "./theme.constants";

export const THEME_CONTROL_LABEL = "Тема оформления";

export const THEME_CHOICE_LABELS: Readonly<Record<ThemeChoice, string>> = {
  [THEME_CHOICE.system]: "Как на устройстве",
  [THEME_CHOICE.light]: "Светлая",
  [THEME_CHOICE.dark]: "Тёмная",
};
