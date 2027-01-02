/** The three forms a Russian noun takes after a whole number. */
export interface RussianPluralForms {
  /** 1, 21, 101, but not 11. */
  readonly one: string;
  /** 2 to 4, 22 to 24, but not 12 to 14. */
  readonly few: string;
  /** 0, 5 to 20, and the rest. */
  readonly many: string;
}

const RUSSIAN_PLURAL_RULES = new Intl.PluralRules("ru");

/** The form that goes with a whole `count`. */
export function pickRussianPlural(count: number, forms: RussianPluralForms): string {
  const category = RUSSIAN_PLURAL_RULES.select(count);
  if (category === "one") return forms.one;
  if (category === "few") return forms.few;
  return forms.many;
}
