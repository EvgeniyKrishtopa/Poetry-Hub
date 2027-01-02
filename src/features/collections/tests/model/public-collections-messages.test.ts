import { describe, expect, it } from "vitest";

import {
  formatCollectionPoemCount,
  getCollectionPoemsLabel,
  PUBLIC_COLLECTIONS_COPY,
  PUBLIC_COLLECTIONS_LOADING_LABEL,
} from "../../model/public-collections-messages";

describe("public collections messages", () => {
  // implements NFR-8 of public-collections
  it("match the proposal's UI copy table verbatim", () => {
    expect(PUBLIC_COLLECTIONS_COPY).toEqual({
      sectionHeading: "Сборники произведений",
      sectionUnavailable: "Сборники сейчас недоступны.",
      poemsHeading: "Произведения",
    });
  });

  // implements FR-3, NFR-6 of collapsible-collections-and-polish
  it.each([
    [1, "1 произведение"],
    [3, "3 произведения"],
    [5, "5 произведений"],
    [11, "11 произведений"],
    [21, "21 произведение"],
  ])("counts %i poems in the right word form", (count, text) => {
    expect(formatCollectionPoemCount(count)).toBe(text);
  });

  // implements NFR-4, NFR-6 of collapsible-collections-and-polish
  it("names the button after its collection", () => {
    expect(getCollectionPoemsLabel("Весна")).toBe("Произведения сборника «Весна»");
  });

  // implements NFR-8 of public-collections
  it("announces loading with the same wording as the poem page", () => {
    expect(PUBLIC_COLLECTIONS_LOADING_LABEL).toBe("Загрузка…");
  });
});
