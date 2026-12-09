import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { PoemTitleList } from "../../components/PoemTitleList/PoemTitleList";
import { AUTUMN_GARDEN, NIGHT_STATION } from "../poem-fixtures";

describe("PoemTitleList", () => {
  // implements FR-5 of vintage-design-upgrade (interaction-styling)
  it("turns every poem title link red on hover and on keyboard focus, with a colour transition", () => {
    render(<PoemTitleList poems={[NIGHT_STATION, AUTUMN_GARDEN]} poemHref={(poemId) => `/account/poems/${poemId}`} />);

    for (const link of screen.getAllByRole("link")) {
      expect(link).toHaveClass("hover:text-title-hover", "focus-visible:text-title-hover", "transition-colors");
    }
  });
});
