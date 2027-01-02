import { describe, expect, it } from "vitest";

import { pickRussianPlural } from "../russian-plural";

const FORMS = { one: "one", few: "few", many: "many" } as const;

describe("pickRussianPlural", () => {
  // implements FR-3 of collapsible-collections-and-polish
  it.each([
    [0, "many"],
    [1, "one"],
    [3, "few"],
    [5, "many"],
    [11, "many"],
    [21, "one"],
    [112, "many"],
  ])("picks the form for %i", (count, form) => {
    expect(pickRussianPlural(count, FORMS)).toBe(form);
  });
});
