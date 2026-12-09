import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PoemTitleList } from "../../components/PoemTitleList/PoemTitleList";
import { AUTUMN_GARDEN, NIGHT_STATION } from "../poem-fixtures";

describe("PoemTitleList", () => {
  // implements FR-4 of vintage-design-upgrade (visual-identity)
  it("draws every poem title link in the display face", () => {
    render(<PoemTitleList poems={[NIGHT_STATION, AUTUMN_GARDEN]} poemHref={(poemId) => `/account/poems/${poemId}`} />);

    for (const link of screen.getAllByRole("link")) expect(link).toHaveClass("font-display");
  });
});
